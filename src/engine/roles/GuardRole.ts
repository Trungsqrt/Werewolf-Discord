// ============================================================
//  src/engine/roles/GuardRole.ts
//  The Guard — protects one player from wolf attacks each night.
// ============================================================

import { ActionOutcome, PlayerStatus } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class GuardRole implements IRole {
  readonly id = 'guard';
  readonly name = 'Guard';
  readonly team = 'villager' as const;
  /** Priority 1 — must run BEFORE Wolf (2) to set isProtected flag. */
  readonly wakeUpPriority = 1;
  readonly hasNightAction = true;
  readonly description =
    'Each night, the Guard chooses one player to shield. If wolves attack '
    + 'the protected player, the attack is nullified. Cannot protect the same '
    + 'player on consecutive nights.';

  /** Track last protected player to enforce the "no repeat" rule. */
  private _lastProtectedId: string | null = null;

  async executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult> {
    const guardEntry = [...session.players.values()].find(
      (p) => p.roleId === this.id && p.status === PlayerStatus.ALIVE,
    );
    const actorId = guardEntry?.userId ?? 'unknown';

    if (!targetId) {
      return {
        actorId,
        targetId: null,
        roleId: this.id,
        outcome: ActionOutcome.NO_ACTION,
        narratorLog: '[GUARD] No protection target selected.',
      };
    }

    if (targetId === this._lastProtectedId) {
      return {
        actorId,
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.INVALID,
        narratorLog: `[GUARD] Cannot protect the same player (${targetId}) on consecutive nights.`,
      };
    }

    const target = session.getPlayer(targetId);
    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId,
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.INVALID,
        narratorLog: `[GUARD] Target ${targetId} is dead or invalid.`,
      };
    }

    // Mutate state through the session's safe API
    session.protectPlayer(targetId);
    this._lastProtectedId = targetId;

    return {
      actorId,
      targetId,
      roleId: this.id,
      outcome: ActionOutcome.SUCCESS,
      narratorLog: `[GUARD] ${target.displayName} is protected tonight.`,
    };
  }
}
