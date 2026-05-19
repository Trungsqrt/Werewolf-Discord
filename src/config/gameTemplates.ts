// ============================================================
//  src/config/gameTemplates.ts
//  Maps player counts (7–15) to balanced role compositions.
//  Adjust role counts here without touching engine logic.
// ============================================================

import type { GameTemplateConfig, RoleComposition } from '../types/interfaces.js';

/**
 * Role ID reference:
 *   villager  – plain Villager (no night action)
 *   wolf      – Werewolf
 *   seer      – Seer (investigates alignment)
 *   guard     – Guard / Bodyguard (protects one player per night)
 *   witch     – Witch (one heal + one poison per game)
 *   hunter    – Hunter (shoots one player on death)
 *   cupid     – Cupid (links two lovers on night-1)
 *   minion    – Wolf-aligned, doesn't know wolves (bluffs)
 */
const compositions: RoleComposition[] = [
  {
    playerCount: 7,
    roles: ['wolf', 'wolf', 'seer', 'guard', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 8,
    roles: ['wolf', 'wolf', 'seer', 'guard', 'witch', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 9,
    roles: ['wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 10,
    roles: ['wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 11,
    roles: ['wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 12,
    roles: ['wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'minion', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 13,
    roles: ['wolf', 'wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'minion', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 14,
    roles: ['wolf', 'wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'minion', 'villager', 'villager', 'villager', 'villager'],
  },
  {
    playerCount: 15,
    roles: ['wolf', 'wolf', 'wolf', 'wolf', 'seer', 'guard', 'witch', 'witch', 'hunter', 'cupid', 'minion', 'villager', 'villager', 'villager', 'villager'],
  },
];

export const GAME_TEMPLATE_CONFIG: GameTemplateConfig = new Map(
  compositions.map((c) => [c.playerCount, c]),
);
