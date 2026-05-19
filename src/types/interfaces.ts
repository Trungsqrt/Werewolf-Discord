// ============================================================
//  src/types/interfaces.ts
//  Canonical interfaces for the Werewolf game engine.
//  The game core has ZERO discord.js imports — pure logic.
// ============================================================

import type { ActionOutcome, GamePhase, PlayerStatus, Team, WinCondition } from './enums.js';

// ── Forward reference (avoids circular import via type-only) ─
import type { GameSession } from '../engine/GameSession.js';

// ─────────────────────────────────────────────────────────────
//  PlayerState
// ─────────────────────────────────────────────────────────────

/** Immutable snapshot of a single player at a point in time. */
export interface PlayerState {
  /** Discord user ID — the canonical unique key. */
  readonly userId: string;
  /** Display name at join time. */
  readonly displayName: string;
  /** Assigned role ID, null until roles are distributed. */
  roleId: string | null;
  /** Current alive/dead status. */
  status: PlayerStatus;
  /** Whether the player is shielded this night (set by Guard). */
  isProtected: boolean;
  /** Whether the player has been poisoned this night (set by Witch). */
  isPoisoned: boolean;
  /** Has this player already cast their vote this round? */
  hasVoted: boolean;
}

// ─────────────────────────────────────────────────────────────
//  ActionIntent
// ─────────────────────────────────────────────────────────────

/**
 * A pending night action submitted by a player.
 * Stored in a queue and resolved in priority order by NightResolver.
 */
export interface ActionIntent {
  /** Role ID that submitted this action. */
  readonly roleId: string;
  /** Discord user ID of the actor. */
  readonly actorId: string;
  /** Discord user ID of the intended target (null = self/no target). */
  readonly targetId: string | null;
  /** Lower number = higher priority (Guard=1, Wolf=2, Witch=3, Seer=0). */
  readonly priority: number;
  /** ISO timestamp when the intent was submitted. */
  readonly submittedAt: string;
}

// ─────────────────────────────────────────────────────────────
//  ActionResult
// ─────────────────────────────────────────────────────────────

/** The computed result after NightResolver processes an intent. */
export interface ActionResult {
  readonly actorId: string;
  readonly targetId: string | null;
  readonly roleId: string;
  readonly outcome: ActionOutcome;
  /**
   * Human-readable log for the narrator/moderator channel.
   * NOT shown to players directly.
   */
  readonly narratorLog: string;
}

// ─────────────────────────────────────────────────────────────
//  IRole  —  Strategy Pattern Contract
// ─────────────────────────────────────────────────────────────

/**
 * Every playable role MUST implement this interface.
 * Roles are pure-logic strategy objects — no Discord imports allowed.
 */
export interface IRole {
  /** Unique machine-readable identifier, e.g. "wolf", "seer". */
  readonly id: string;
  /** Human-readable display name shown in embeds. */
  readonly name: string;
  /** Faction alignment for win-condition evaluation. */
  readonly team: Team;
  /**
   * Wake-up priority during night resolution.
   * LOWER value = resolved FIRST.
   * Recommended defaults:  Seer=0, Guard=1, Wolf=2, Witch=3
   */
  readonly wakeUpPriority: number;
  /**
   * Whether this role performs an action every night.
   * Roles like Villager have no night action.
   */
  readonly hasNightAction: boolean;
  /**
   * Full role flavour text shown in the role-card embed.
   */
  readonly description: string;
  /**
   * Execute this role's night logic and return an ActionResult.
   * NOTE: Mutates session state (e.g., marks isProtected) only
   *       through the session's safe mutation API, never directly.
   *
   * @param session  Live GameSession reference (engine side)
   * @param targetId The chosen target's Discord user ID (or null)
   */
  executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult>;
}

// ─────────────────────────────────────────────────────────────
//  GameTemplateConfig
// ─────────────────────────────────────────────────────────────

/**
 * Maps a player count to an ordered list of role IDs.
 * The engine picks from this map when distributing roles.
 */
export interface RoleComposition {
  readonly playerCount: number;
  /** Array of role IDs, one per player seat. */
  readonly roles: ReadonlyArray<string>;
}

export type GameTemplateConfig = ReadonlyMap<number, RoleComposition>;

// ─────────────────────────────────────────────────────────────
//  Night Resolution
// ─────────────────────────────────────────────────────────────

/** Final summary produced by NightResolver after processing the queue. */
export interface NightResolutionSummary {
  readonly round: number;
  /** User IDs of players confirmed dead after this night. */
  readonly deaths: ReadonlyArray<string>;
  /** User IDs of players who were attacked but saved. */
  readonly saves: ReadonlyArray<string>;
  /** Ordered log entries for narrator debugging. */
  readonly log: ReadonlyArray<ActionResult>;
}

// ─────────────────────────────────────────────────────────────
//  Vote
// ─────────────────────────────────────────────────────────────

export interface VoteRecord {
  readonly voterId: string;
  readonly targetId: string;
  readonly castedAt: string;
}

export interface VoteResult {
  /** The player eliminated by vote, or null if tied. */
  eliminated: string | null;
  /** Full tally: { userId -> voteCount } */
  tally: Map<string, number>;
  /** True when two or more players share the highest vote count. */
  isTied: boolean;
}

// ─────────────────────────────────────────────────────────────
//  Discord-Layer Ports  (adapters implement these)
// ─────────────────────────────────────────────────────────────

/**
 * Port interface consumed by the game engine to push UI events
 * without depending on Discord.js directly.
 * Implement this in the Discord adapter layer.
 */
export interface IDiscordPort {
  /** Announce a message to the main game channel. */
  broadcastToGame(guildId: string, message: string): Promise<void>;
  /** Send an ephemeral DM or follow-up to a specific user. */
  sendToUser(userId: string, message: string): Promise<void>;
  /** Called when a phase transition completes. */
  onPhaseChanged(guildId: string, newPhase: GamePhase): Promise<void>;
  /** Called when night resolution produces deaths. */
  onNightResolved(guildId: string, summary: NightResolutionSummary): Promise<void>;
  /** Called when the game ends. */
  onGameEnd(guildId: string, condition: WinCondition): Promise<void>;
}
