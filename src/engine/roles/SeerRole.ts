// ============================================================
//  src/engine/roles/SeerRole.ts
//  The Seer — privately reveals one player's team alignment.
// ============================================================

import { ActionOutcome, PlayerStatus } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class SeerRole implements IRole {
  readonly id = 'seer';
  readonly name = 'Seer';
  readonly team = 'villager' as const;
  /**
   * Priority 0 — the Seer wakes up first. Pure information;
   * no state mutation beyond reading alignment.
   */
  readonly wakeUpPriority = 0;
  readonly hasNightAction = true;
  readonly description =
    'Each night, the Seer may investigate one player and learn whether '
    + 'they are a Werewolf or not. Use this knowledge to guide the village.';

  async executeNightAction(
    session: GameSession,
    targetId: string | null,
  ): Promise<ActionResult> {
    // Find the seer's userId (first alive seer in session)
    const seerEntry = [...session.players.values()].find(
      (p) => p.roleId === this.id && p.status === PlayerStatus.ALIVE,
    );
    const actorId = seerEntry?.userId ?? 'unknown';

    if (!targetId) {
      return {
        actorId,
        targetId: null,
        roleId: this.id,
        outcome: ActionOutcome.NO_ACTION,
        narratorLog: '[SEER] No investigation target selected.',
      };
    }

    const target = session.getPlayer(targetId);

    if (!target || target.status === PlayerStatus.DEAD) {
      return {
        actorId,
        targetId,
        roleId: this.id,
        outcome: ActionOutcome.INVALID,
        narratorLog: `[SEER] Target ${targetId} is dead or invalid.`,
      };
    }

    // Reveal alignment using the session's safe API
    const alignment = session.revealAlignment(targetId);

    return {
      actorId,
      targetId,
      roleId: this.id,
      outcome: ActionOutcome.SUCCESS,
      // The Discord adapter reads this and sends an ephemeral message to the Seer.
      narratorLog: `[SEER] ${target.displayName} is a "${alignment ?? 'unknown'}".`,
    };
  }
}
