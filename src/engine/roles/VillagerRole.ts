// ============================================================
//  src/engine/roles/VillagerRole.ts
//  Plain Villager — no night action, no special abilities.
// ============================================================

import { ActionOutcome } from '../../types/enums.js';
import type { ActionResult, IRole } from '../../types/interfaces.js';
import type { GameSession } from '../GameSession.js';

export class VillagerRole implements IRole {
  readonly id = 'villager';
  readonly name = 'Villager';
  readonly team = 'villager' as const;
  readonly wakeUpPriority = 99;
  readonly hasNightAction = false;
  readonly description =
    'A plain member of the village with no special powers. '
    + 'Use your wits to identify the wolves during the day and vote them out!';

  async executeNightAction(
    _session: GameSession,
    _targetId: string | null,
  ): Promise<ActionResult> {
    // Villagers do not act at night.
    return {
      actorId: 'villager',
      targetId: null,
      roleId: this.id,
      outcome: ActionOutcome.NO_ACTION,
      narratorLog: '[VILLAGER] No night action.',
    };
  }
}
