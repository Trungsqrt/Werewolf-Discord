// ============================================================
//  src/engine/roles/HunterRole.ts
//  The Hunter — shoots one player upon their own death.
//  (Triggered reactively, not during the normal night queue.)
// ============================================================

import { ActionOutcome, PlayerStatus } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class HunterRole implements IRole {
  readonly id = 'hunter';
  readonly name = 'Hunter';
  readonly team = 'villager' as const;
  readonly wakeUpPriority = 99; // Not in the normal night queue
  readonly hasNightAction = false;
  readonly description =
    'When the Hunter is eliminated (by vote or wolves), they immediately '
    + 'shoot one other player of their choice, taking them down as well.';

  /**
   * Called by the Discord adapter when the Hunter is killed.
   * The adapter prompts the Hunter to choose a target, then calls this.
   */
  async executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult> {
    const hunterEntry = [...session.players.values()].find(
      (p) => p.roleId === this.id,
    );
    const actorId = hunterEntry?.userId ?? 'unknown';

    if (!targetId) {
      return {
        actorId,
        targetId: null,
        roleId: this.id,
        outcome: ActionOutcome.NO_ACTION,
        narratorLog: '[HUNTER] Hunter did not shoot anyone.',
      };
    }

    const target = session.getPlayer(targetId);
    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId,
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.INVALID,
        narratorLog: `[HUNTER] Shot target ${targetId} is invalid.`,
      };
    }

    return {
      actorId,
      targetId,
      roleId: this.id,
      outcome: ActionOutcome.SUCCESS,
      narratorLog: `[HUNTER] ${target.displayName} was shot by the dying Hunter.`,
    };
  }
}
