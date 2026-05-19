// ============================================================
//  src/engine/NightResolver.ts
//  Priority-based, race-condition-free night action processor.
// ============================================================

import { ActionOutcome } from '../types/enums.js';
import type {
  ActionIntent,
  ActionResult,
  NightResolutionSummary,
} from '../types/interfaces.js';
import type { GameSession } from './GameSession.js';

/**
 * Stateless utility class that resolves a queued list of night
 * action intents in priority order.
 *
 * Resolution pipeline (lower priority number = runs first):
 *   Priority 0 — Seer    (pure info, no state mutation needed here)
 *   Priority 1 — Guard   (marks isProtected before wolf resolves)
 *   Priority 2 — Wolf    (attacks; blocked if target isProtected)
 *   Priority 3 — Witch   (heal undoes a wolf kill; poison adds a death)
 *
 * All intents are processed sequentially (no concurrent mutations).
 * The method returns a clean, immutable NightResolutionSummary.
 */
export class NightResolver {
  /**
   * Main entry point.  Call once per night with the full intent queue.
   */
  static async resolve(
    queue: ReadonlyArray<ActionIntent>,
    session: GameSession,
  ): Promise<NightResolutionSummary> {
    // 1. Sort by priority (stable sort to keep submission order for ties)
    const sorted = [...queue].sort((a, b) => a.priority - b.priority);

    const log: ActionResult[] = [];

    // 2. Track who has been marked for death this night.
    //    We use a Set so we can undo (Witch heal) cleanly.
    const pendingDeaths = new Set<string>();

    // 3. Process each intent through the role's executeNightAction.
    for (const intent of sorted) {
      const role = session.getRoleForPlayer(intent.actorId);
      if (!role) {
        log.push({
          actorId: intent.actorId,
          targetId: intent.targetId,
          roleId: intent.roleId,
          outcome: ActionOutcome.INVALID,
          narratorLog: `[SKIP] Actor ${intent.actorId} has no role instance.`,
        });
        continue;
      }

      const result = await role.executeNightAction(session, intent.targetId);
      log.push(result);

      // Post-process: track deaths created by this action
      this._applyResultToDeathSet(result, pendingDeaths, session);
    }

    // 4. Materialise final deaths — alive players only
    const deaths: string[] = [];
    const saves: string[] = [];

    for (const userId of pendingDeaths) {
      deaths.push(userId);
    }

    // Players protected who were attacked (already removed from pendingDeaths)
    for (const intent of sorted) {
      if (
        intent.roleId === 'wolf' &&
        intent.targetId &&
        !pendingDeaths.has(intent.targetId) &&
        session.getPlayer(intent.targetId)?.isProtected
      ) {
        saves.push(intent.targetId);
      }
    }

    return {
      round: session.round,
      deaths: [...new Set(deaths)],
      saves:  [...new Set(saves)],
      log,
    };
  }

  // ─────────────────────────────────────────────────────────
  //  Private Helpers
  // ─────────────────────────────────────────────────────────

  private static _applyResultToDeathSet(
    result: ActionResult,
    pendingDeaths: Set<string>,
    session: GameSession,
  ): void {
    if (!result.targetId) return;
    const target = session.getPlayer(result.targetId);
    if (!target) return;

    switch (result.roleId) {
      case 'wolf':
        // Wolf attack: add to deaths unless target is protected
        if (!target.isProtected && result.outcome === ActionOutcome.SUCCESS) {
          pendingDeaths.add(result.targetId);
        }
        break;

      case 'witch_heal':
        // Witch uses her heal potion: remove from pending deaths
        pendingDeaths.delete(result.targetId);
        break;

      case 'witch_poison':
        // Witch uses her poison potion: add to pending deaths
        if (result.outcome === ActionOutcome.SUCCESS) {
          pendingDeaths.add(result.targetId);
        }
        break;

      // Guard and Seer don't add/remove from death set;
      // Guard's mutation (isProtected) is done inside GuardRole.executeNightAction.
      default:
        break;
    }
  }
}
