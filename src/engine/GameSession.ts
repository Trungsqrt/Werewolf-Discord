// ============================================================
//  src/engine/GameSession.ts
//  The Finite State Machine that owns all game state.
//  ZERO discord.js imports — pure engine logic.
// ============================================================

import { EventEmitter } from 'events';
import {
  ActionOutcome,
  GamePhase,
  PlayerStatus,
  WinCondition,
} from '../types/enums.js';
import type {
  ActionIntent,
  GameTemplateConfig,
  IDiscordPort,
  IRole,
  NightResolutionSummary,
  PlayerState,
  VoteRecord,
  VoteResult,
} from '../types/interfaces.js';
import { GAME_TEMPLATE_CONFIG } from '../config/gameTemplates.js';
import { NightResolver } from './NightResolver.js';
import { RoleRegistry } from './RoleRegistry.js';

// ─────────────────────────────────────────────────────────────
//  Types
// ─────────────────────────────────────────────────────────────

export interface GameSessionOptions {
  guildId: string;
  hostUserId: string;
  templateConfig?: GameTemplateConfig;
  /** Phase timers in ms. Defaults come from env vars. */
  timers?: Partial<PhaseTimers>;
  /** Optional Discord adapter (can be injected later). */
  discordPort?: IDiscordPort;
}

interface PhaseTimers {
  night: number;
  day: number;
  vote: number;
}

// ─────────────────────────────────────────────────────────────
//  GameSession
// ─────────────────────────────────────────────────────────────

/**
 * Central Finite State Machine for one game instance per guild.
 * Emits typed events that the Discord adapter layer listens to.
 *
 * Event catalogue:
 *   'phase:changed'   (phase: GamePhase)
 *   'night:resolved'  (summary: NightResolutionSummary)
 *   'vote:result'     (result: VoteResult)
 *   'game:ended'      (condition: WinCondition)
 *   'player:died'     (userId: string, reason: string)
 *   'error'           (err: Error)
 */
export class GameSession extends EventEmitter {
  // ── Identity ──────────────────────────────────────────────
  readonly guildId: string;
  readonly hostUserId: string;
  readonly sessionId: string;

  // ── State ─────────────────────────────────────────────────
  private _phase: GamePhase = GamePhase.LOBBY;
  private _round: number = 0;

  // ── Players ───────────────────────────────────────────────
  private readonly _players: Map<string, PlayerState> = new Map();

  // ── Roles ─────────────────────────────────────────────────
  private readonly _roleRegistry: RoleRegistry;
  private readonly _templateConfig: GameTemplateConfig;

  // ── Night action queue ────────────────────────────────────
  private _nightQueue: ActionIntent[] = [];

  // ── Votes ─────────────────────────────────────────────────
  private readonly _votes: VoteRecord[] = [];

  // ── Witch one-use abilities ───────────────────────────────
  private readonly _witchHealUsed: Set<string> = new Set(); // per userId
  private readonly _witchPoisonUsed: Set<string> = new Set();

  // ── Timers ────────────────────────────────────────────────
  private _phaseTimer: NodeJS.Timeout | null = null;
  private readonly _timers: PhaseTimers;

  // ── Discord port ──────────────────────────────────────────
  private _discordPort: IDiscordPort | null;

  constructor(opts: GameSessionOptions) {
    super();
    this.guildId = opts.guildId;
    this.hostUserId = opts.hostUserId;
    this.sessionId = `${opts.guildId}-${Date.now()}`;
    this._templateConfig = opts.templateConfig ?? GAME_TEMPLATE_CONFIG;
    this._roleRegistry = new RoleRegistry();
    this._discordPort = opts.discordPort ?? null;
    this._timers = {
      night: opts.timers?.night ?? Number(process.env['NIGHT_PHASE_DURATION_MS']) || 60_000,
      day:   opts.timers?.day   ?? Number(process.env['DAY_PHASE_DURATION_MS'])   || 180_000,
      vote:  opts.timers?.vote  ?? Number(process.env['VOTE_PHASE_DURATION_MS'])  || 60_000,
    };
  }

  // ─────────────────────────────────────────────────────────
  //  Public Accessors
  // ─────────────────────────────────────────────────────────

  get phase(): GamePhase { return this._phase; }
  get round(): number    { return this._round; }

  /** Returns a read-only snapshot of all players. */
  get players(): ReadonlyMap<string, PlayerState> { return this._players; }

  getPlayer(userId: string): PlayerState | undefined {
    return this._players.get(userId);
  }

  getAlivePlayers(): PlayerState[] {
    return [...this._players.values()].filter((p) => p.status === PlayerStatus.ALIVE);
  }

  getRoleForPlayer(userId: string): IRole | undefined {
    const player = this._players.get(userId);
    if (!player?.roleId) return undefined;
    return this._roleRegistry.get(player.roleId);
  }

  // ─────────────────────────────────────────────────────────
  //  Lobby Phase
  // ─────────────────────────────────────────────────────────

  /**
   * Add a player to the lobby.
   * @throws If the game is not in LOBBY phase or player already joined.
   */
  addPlayer(userId: string, displayName: string): void {
    this._assertPhase(GamePhase.LOBBY);
    if (this._players.has(userId)) {
      throw new Error(`Player ${userId} already in session.`);
    }
    if (this._players.size >= 15) {
      throw new Error('Maximum player limit (15) reached.');
    }

    this._players.set(userId, {
      userId,
      displayName,
      roleId: null,
      status: PlayerStatus.ALIVE,
      isProtected: false,
      isPoisoned: false,
      hasVoted: false,
    });
  }

  removePlayer(userId: string): void {
    this._assertPhase(GamePhase.LOBBY);
    this._players.delete(userId);
  }

  // ─────────────────────────────────────────────────────────
  //  ROLE_DISTRIBUTION Phase
  // ─────────────────────────────────────────────────────────

  /**
   * Transitions from LOBBY → ROLE_DISTRIBUTION, shuffles and
   * assigns roles, then auto-transitions to NIGHT.
   */
  async startGame(): Promise<void> {
    this._assertPhase(GamePhase.LOBBY);
    const count = this._players.size;
    if (count < 7) throw new Error('Minimum 7 players required.');

    const composition = this._templateConfig.get(count);
    if (!composition) throw new Error(`No role composition defined for ${count} players.`);

    this._transitionTo(GamePhase.ROLE_DISTRIBUTION);
    this._distributeRoles(composition.roles);

    // Notify Discord adapter of phase change
    await this._discordPort?.onPhaseChanged(this.guildId, GamePhase.ROLE_DISTRIBUTION);

    // Auto-advance to first night
    await this.startNight();
  }

  private _distributeRoles(roleIds: ReadonlyArray<string>): void {
    const shuffled = this._fisherYatesShuffle([...roleIds]);
    const playerIds = [...this._players.keys()];

    playerIds.forEach((userId, idx) => {
      const player = this._players.get(userId)!;
      player.roleId = shuffled[idx] ?? 'villager';
    });
  }

  // ─────────────────────────────────────────────────────────
  //  NIGHT Phase
  // ─────────────────────────────────────────────────────────

  async startNight(): Promise<void> {
    this._assertPhaseOneOf([GamePhase.ROLE_DISTRIBUTION, GamePhase.DAY]);
    this._round++;
    this._nightQueue = [];
    this._resetNightFlags();
    this._transitionTo(GamePhase.NIGHT);

    await this._discordPort?.onPhaseChanged(this.guildId, GamePhase.NIGHT);

    // Auto-resolve night after timer
    this._phaseTimer = setTimeout(() => this.resolveNight(), this._timers.night);
  }

  /**
   * Submit a night action intent from a player with a special role.
   * Validates phase and role. Guards against duplicate submissions.
   */
  async submitNightAction(actorId: string, targetId: string | null): Promise<void> {
    this._assertPhase(GamePhase.NIGHT);

    const actor = this._getAlivePlayer(actorId);
    const role = actor.roleId ? this._roleRegistry.get(actor.roleId) : undefined;

    if (!role?.hasNightAction) {
      throw new Error(`Role "${actor.roleId}" has no night action.`);
    }

    // Prevent duplicate submission
    if (this._nightQueue.some((i) => i.actorId === actorId)) {
      throw new Error(`Player ${actorId} already submitted a night action.`);
    }

    const intent: ActionIntent = {
      roleId: role.id,
      actorId,
      targetId,
      priority: role.wakeUpPriority,
      submittedAt: new Date().toISOString(),
    };

    this._nightQueue.push(intent);
  }

  /**
   * Force-resolve the night phase (called by timer or manually by host).
   */
  async resolveNight(): Promise<void> {
    this._assertPhase(GamePhase.NIGHT);
    this._clearTimer();

    const summary = await NightResolver.resolve(this._nightQueue, this);

    // Apply deaths
    for (const userId of summary.deaths) {
      this._killPlayer(userId, 'wolf_attack');
    }

    await this._discordPort?.onNightResolved(this.guildId, summary);
    this.emit('night:resolved', summary);

    const winCondition = this._checkWinCondition();
    if (winCondition !== WinCondition.NONE) {
      return this._endGame(winCondition);
    }

    await this.startDay();
  }

  // ─────────────────────────────────────────────────────────
  //  DAY Phase
  // ─────────────────────────────────────────────────────────

  async startDay(): Promise<void> {
    this._transitionTo(GamePhase.DAY);
    await this._discordPort?.onPhaseChanged(this.guildId, GamePhase.DAY);

    this._phaseTimer = setTimeout(() => this.startVote(), this._timers.day);
  }

  // ─────────────────────────────────────────────────────────
  //  VOTE Phase
  // ─────────────────────────────────────────────────────────

  async startVote(): Promise<void> {
    this._assertPhaseOneOf([GamePhase.DAY]);
    this._clearTimer();
    this._votes.length = 0;
    this._resetVoteFlags();
    this._transitionTo(GamePhase.VOTE);

    await this._discordPort?.onPhaseChanged(this.guildId, GamePhase.VOTE);

    this._phaseTimer = setTimeout(() => this.resolveVote(), this._timers.vote);
  }

  castVote(voterId: string, targetId: string): void {
    this._assertPhase(GamePhase.VOTE);
    const voter = this._getAlivePlayer(voterId);
    if (voter.hasVoted) throw new Error(`${voterId} already voted.`);

    this._getAlivePlayer(targetId); // validates target is alive

    voter.hasVoted = true;
    this._votes.push({ voterId, targetId, castedAt: new Date().toISOString() });
  }

  async resolveVote(): Promise<void> {
    this._assertPhase(GamePhase.VOTE);
    this._clearTimer();

    const result = this._tallyVotes();
    this.emit('vote:result', result);

    if (result.eliminated && !result.isTied) {
      this._killPlayer(result.eliminated, 'village_vote');

      const winCondition = this._checkWinCondition();
      if (winCondition !== WinCondition.NONE) {
        return this._endGame(winCondition);
      }
    }

    // Loop back to night
    await this.startNight();
  }

  // ─────────────────────────────────────────────────────────
  //  Safe Mutation API  (used by role implementations)
  // ─────────────────────────────────────────────────────────

  /** Mark a player as protected for this night (called by Guard). */
  protectPlayer(userId: string): void {
    const player = this._players.get(userId);
    if (player) player.isProtected = true;
  }

  /** Mark a player as poisoned (called by Witch). */
  poisonPlayer(userId: string): void {
    const player = this._players.get(userId);
    if (player) player.isPoisoned = true;
  }

  /** Reveal the team/alignment of a player (used by Seer). */
  revealAlignment(targetId: string): 'wolf' | 'villager' | 'neutral' | null {
    const player = this._players.get(targetId);
    if (!player?.roleId) return null;
    return this._roleRegistry.get(player.roleId)?.team ?? null;
  }

  hasWitchUsedHeal(userId: string): boolean {
    return this._witchHealUsed.has(userId);
  }

  hasWitchUsedPoison(userId: string): boolean {
    return this._witchPoisonUsed.has(userId);
  }

  markWitchHealUsed(userId: string): void {
    this._witchHealUsed.add(userId);
  }

  markWitchPoisonUsed(userId: string): void {
    this._witchPoisonUsed.add(userId);
  }

  // ─────────────────────────────────────────────────────────
  //  Discord Port Injection
  // ─────────────────────────────────────────────────────────

  setDiscordPort(port: IDiscordPort): void {
    this._discordPort = port;
  }

  // ─────────────────────────────────────────────────────────
  //  Private Helpers
  // ─────────────────────────────────────────────────────────

  private _transitionTo(phase: GamePhase): void {
    this._phase = phase;
    this.emit('phase:changed', phase);
  }

  private async _endGame(condition: WinCondition): Promise<void> {
    this._clearTimer();
    this._transitionTo(GamePhase.END_GAME);
    await this._discordPort?.onGameEnd(this.guildId, condition);
    this.emit('game:ended', condition);
  }

  private _killPlayer(userId: string, reason: string): void {
    const player = this._players.get(userId);
    if (!player) return;
    player.status = PlayerStatus.DEAD;
    this.emit('player:died', userId, reason);
  }

  private _getAlivePlayer(userId: string): PlayerState {
    const player = this._players.get(userId);
    if (!player) throw new Error(`Player ${userId} not found in session.`);
    if (player.status === PlayerStatus.DEAD) throw new Error(`Player ${userId} is dead.`);
    return player;
  }

  private _resetNightFlags(): void {
    for (const p of this._players.values()) {
      p.isProtected = false;
      p.isPoisoned = false;
    }
  }

  private _resetVoteFlags(): void {
    for (const p of this._players.values()) {
      p.hasVoted = false;
    }
  }

  private _tallyVotes(): VoteResult {
    const tally = new Map<string, number>();
    for (const v of this._votes) {
      tally.set(v.targetId, (tally.get(v.targetId) ?? 0) + 1);
    }

    let maxVotes = 0;
    let topCandidates: string[] = [];

    for (const [userId, count] of tally) {
      if (count > maxVotes) {
        maxVotes = count;
        topCandidates = [userId];
      } else if (count === maxVotes) {
        topCandidates.push(userId);
      }
    }

    const isTied = topCandidates.length > 1;
    const eliminated = isTied ? null : (topCandidates[0] ?? null);
    return { eliminated, tally, isTied };
  }

  private _checkWinCondition(): WinCondition {
    const alive = this.getAlivePlayers();
    const wolves = alive.filter((p) => {
      const role = p.roleId ? this._roleRegistry.get(p.roleId) : undefined;
      return role?.team === 'wolf';
    });
    const nonWolves = alive.filter((p) => {
      const role = p.roleId ? this._roleRegistry.get(p.roleId) : undefined;
      return role?.team !== 'wolf';
    });

    if (wolves.length === 0) return WinCondition.VILLAGERS_WIN;
    if (wolves.length >= nonWolves.length) return WinCondition.WOLVES_WIN;
    return WinCondition.NONE;
  }

  private _assertPhase(expected: GamePhase): void {
    if (this._phase !== expected) {
      throw new Error(
        `Invalid action: game is in "${this._phase}" phase, expected "${expected}".`,
      );
    }
  }

  private _assertPhaseOneOf(allowed: GamePhase[]): void {
    if (!allowed.includes(this._phase)) {
      throw new Error(
        `Invalid action: game is in "${this._phase}" phase, expected one of [${allowed.join(', ')}].`,
      );
    }
  }

  private _clearTimer(): void {
    if (this._phaseTimer) {
      clearTimeout(this._phaseTimer);
      this._phaseTimer = null;
    }
  }

  /** Fisher-Yates in-place shuffle. */
  private _fisherYatesShuffle<T>(arr: T[]): T[] {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j]!, arr[i]!];
    }
    return arr;
  }
}
