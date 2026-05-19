// ============================================================
//  src/discord/GameSessionManager.ts
//  Singleton registry of active GameSession instances per guild.
//  Ensures exactly one game runs per Discord guild at a time.
// ============================================================

import type { Snowflake } from 'discord.js';
import { GameSession, type GameSessionOptions } from '../engine/GameSession.js';

export class GameSessionManager {
  private static _instance: GameSessionManager;
  private readonly _sessions: Map<Snowflake, GameSession> = new Map();

  private constructor() {}

  static getInstance(): GameSessionManager {
    if (!GameSessionManager._instance) {
      GameSessionManager._instance = new GameSessionManager();
    }
    return GameSessionManager._instance;
  }

  /**
   * Creates and stores a new session for a guild.
   * @throws If a session already exists for this guild.
   */
  createSession(opts: GameSessionOptions): GameSession {
    if (this._sessions.has(opts.guildId)) {
      throw new Error(`A game is already running in guild ${opts.guildId}.`);
    }
    const session = new GameSession(opts);
    this._sessions.set(opts.guildId, session);

    // Auto-clean on game end
    session.once('game:ended', () => {
      this._sessions.delete(opts.guildId);
    });

    return session;
  }

  getSession(guildId: Snowflake): GameSession | undefined {
    return this._sessions.get(guildId);
  }

  /**
   * Force-terminate a session (host abort / bot restart recovery).
   */
  destroySession(guildId: Snowflake): void {
    const session = this._sessions.get(guildId);
    if (!session) return;
    session.removeAllListeners();
    this._sessions.delete(guildId);
  }

  hasSession(guildId: Snowflake): boolean {
    return this._sessions.has(guildId);
  }
}
