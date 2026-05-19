// ============================================================
//  src/types/enums.ts
//  All shared enumerations for the Werewolf game engine.
// ============================================================

/**
 * Strict Finite State Machine phases.
 * Transitions are ONE-WAY within a round:
 *   LOBBY → ROLE_DISTRIBUTION → NIGHT ↔ DAY → VOTE → NIGHT (loop)
 *   Any phase → END_GAME (on win condition)
 */
export enum GamePhase {
  LOBBY = 'LOBBY',
  ROLE_DISTRIBUTION = 'ROLE_DISTRIBUTION',
  NIGHT = 'NIGHT',
  DAY = 'DAY',
  VOTE = 'VOTE',
  END_GAME = 'END_GAME',
}

/** Which faction wins the game. */
export enum WinCondition {
  VILLAGERS_WIN = 'VILLAGERS_WIN',
  WOLVES_WIN = 'WOLVES_WIN',
  NEUTRAL_WIN = 'NEUTRAL_WIN',
  NONE = 'NONE',
}

/** Outcome of a single night action resolution step. */
export enum ActionOutcome {
  SUCCESS = 'SUCCESS',
  BLOCKED = 'BLOCKED',  // target was protected
  INVALID = 'INVALID',  // target is dead / wrong phase
  NO_ACTION = 'NO_ACTION',
}

/** The player's current alive status. */
export enum PlayerStatus {
  ALIVE = 'ALIVE',
  DEAD = 'DEAD',
}

/** Team alignment used for win-condition checks. */
export type Team = 'villager' | 'wolf' | 'neutral';
