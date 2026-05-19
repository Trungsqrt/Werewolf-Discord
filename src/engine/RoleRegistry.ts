// ============================================================
//  src/engine/RoleRegistry.ts
//  Singleton map from role ID → IRole implementation.
//  Register every concrete role class here.
// ============================================================

import type { IRole } from '../types/interfaces.js';
import { WolfRole }     from './roles/WolfRole.js';
import { SeerRole }     from './roles/SeerRole.js';
import { GuardRole }    from './roles/GuardRole.js';
import { WitchRole }    from './roles/WitchRole.js';
import { HunterRole }   from './roles/HunterRole.js';
import { VillagerRole } from './roles/VillagerRole.js';

export class RoleRegistry {
  private readonly _roles: Map<string, IRole>;

  constructor() {
    this._roles = new Map<string, IRole>([
      ['wolf',     new WolfRole()],
      ['seer',     new SeerRole()],
      ['guard',    new GuardRole()],
      ['witch',    new WitchRole()],
      ['hunter',   new HunterRole()],
      ['villager', new VillagerRole()],
      // Add cupid, minion, etc. here as you implement them
    ]);
  }

  get(roleId: string): IRole | undefined {
    return this._roles.get(roleId);
  }

  getAll(): ReadonlyArray<IRole> {
    return [...this._roles.values()];
  }
}
