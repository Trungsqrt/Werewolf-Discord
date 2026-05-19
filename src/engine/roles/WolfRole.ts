// ============================================================
//  src/engine/roles/WolfRole.ts
//  The Werewolf — kills one villager per night.
// ============================================================

import { ActionOutcome, PlayerStatus } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class WolfRole implements IRole {
  readonly id = 'wolf';
  readonly name = 'Werewolf';
  readonly team = 'wolf' as const;
  /**
   * Priority 2 — runs AFTER Guard (1) so protection is already applied,
   * but BEFORE Witch (3) so the Witch can see who was attacked.
   */
  readonly wakeUpPriority = 2;
  readonly hasNightAction = true;
  readonly description =
    'Every night, the Werewolves collectively choose one villager to devour. '
    + 'They win when wolves equal or outnumber the remaining villagers.';

  async executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult> {
    if (!targetId) {
      return {
        actorId: 'wolf_team',
        targetId: null,
        roleId: this.id,
        outcome: ActionOutcome.NO_ACTION,
        narratorLog: '[WOLF] No target selected — nobody was attacked tonight.',
      };
    }

    const target = session.getPlayer(targetId);

    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId: 'wolf_team',
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.INVALID,
        narratorLog: `[WOLF] Target ${targetId} is already dead or invalid.`,
      };
    }

    if (target.isProtected) {
      return {
        actorId: 'wolf_team',
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.BLOCKED,
        narratorLog: `[WOLF] Attack on ${target.displayName} was BLOCKED by the Guard.`,
      };
    }

    // The actual death is applied by NightResolver via the summary,
    // not directly here — keeps resolution atomic.
    return {
      actorId: 'wolf_team',
      targetId,
      roleId: this.id,
      outcome: ActionOutcome.SUCCESS,
      narratorLog: `[WOLF] ${target.displayName} was attacked by the wolves.`,
    };
  }
}
