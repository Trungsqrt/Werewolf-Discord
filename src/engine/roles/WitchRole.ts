// ============================================================
//  src/engine/roles/WitchRole.ts
//  The Witch — one heal potion and one poison potion per game.
//  Uses two ActionIntent entries submitted separately:
//    roleId 'witch_heal'   — undo the wolf kill
//    roleId 'witch_poison' — kill another player
// ============================================================

import { ActionOutcome, PlayerStatus } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class WitchRole implements IRole {
  readonly id = 'witch';
  readonly name = 'Witch';
  readonly team = 'villager' as const;
  /** Priority 3 — runs AFTER Wolf (2) so she can react to the kill. */
  readonly wakeUpPriority = 3;
  readonly hasNightAction = true;
  readonly description =
    'The Witch has two single-use potions: a healing potion to save the '
    + "wolf's victim, and a poison potion to eliminate any other player. "
    + 'She may use both on the same night.';

  async executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult> {
    // The Witch's intent is submitted with a compound targetId:
    //   "heal:<userId>"   or   "poison:<userId>"
    // The Discord adapter formats the select menu value accordingly.
    const witchEntry = [...session.players.values()].find(
      (p) => p.roleId === this.id && p.status === PlayerStatus.ALIVE,
    );
    const actorId = witchEntry?.userId ?? 'unknown';

    if (!targetId) {
      return {
        actorId,
        targetId: null,
        roleId: this.id,
        outcome: ActionOutcome.NO_ACTION,
        narratorLog: '[WITCH] Witch chose not to act tonight.',
      };
    }

    const [action, resolvedTargetId] = targetId.split(':') as [string, string];

    if (action === 'heal') {
      return this._applyHeal(session, actorId, resolvedTargetId);
    }
    if (action === 'poison') {
      return this._applyPoison(session, actorId, resolvedTargetId);
    }

    return {
      actorId,
      targetId,
      roleId: this.id,
      outcome: ActionOutcome.INVALID,
      narratorLog: `[WITCH] Unknown action format: "${targetId}".`,
    };
  }

  private _applyHeal(
    session: GameSession,
    actorId: string,
    targetId: string,
  ): ActionResult {
    if (session.hasWitchUsedHeal(actorId)) {
      return {
        actorId,
        targetId,
        roleId: 'witch_heal',
        outcome: ActionOutcome.BLOCKED,
        narratorLog: '[WITCH] Heal potion already used.',
      };
    }

    const target = session.getPlayer(targetId);
    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId,
        targetId,
        roleId: 'witch_heal',
        outcome: ActionOutcome.INVALID,
        narratorLog: `[WITCH] Heal target ${targetId} is invalid.`,
      };
    }

    session.markWitchHealUsed(actorId);
    // NightResolver checks roleId === 'witch_heal' and removes target from pendingDeaths
    return {
      actorId,
      targetId,
      roleId: 'witch_heal',
      outcome: ActionOutcome.SUCCESS,
      narratorLog: `[WITCH] ${target.displayName} was saved by the Witch's healing potion.`,
    };
  }

  private _applyPoison(
    session: GameSession,
    actorId: string,
    targetId: string,
  ): ActionResult {
    if (session.hasWitchUsedPoison(actorId)) {
      return {
        actorId,
        targetId,
        roleId: 'witch_poison',
        outcome: ActionOutcome.BLOCKED,
        narratorLog: '[WITCH] Poison potion already used.',
      };
    }

    const target = session.getPlayer(targetId);
    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId,
        targetId,
        roleId: 'witch_poison',
        outcome: ActionOutcome.INVALID,
        narratorLog: `[WITCH] Poison target ${targetId} is invalid.`,
      };
    }

    session.poisonPlayer(targetId);
    session.markWitchPoisonUsed(actorId);

    return {
      actorId,
      targetId,
      roleId: 'witch_poison',
      outcome: ActionOutcome.SUCCESS,
      narratorLog: `[WITCH] ${target.displayName} was poisoned by the Witch.`,
    };
  }
}
