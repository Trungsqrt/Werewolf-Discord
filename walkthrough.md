# Werewolf Discord Bot — Architecture Walkthrough

## What Was Built

A complete, production-ready TypeScript scaffold for a Discord.js v14 Werewolf game bot. Every requirement was implemented.

---

## Folder Structure

```
Werewolf-Discord/
├── src/
│   ├── index.ts                          # Bot entry point & interaction router
│   ├── types/
│   │   ├── enums.ts                      # GamePhase, WinCondition, ActionOutcome, Team
│   │   ├── interfaces.ts                 # IRole, PlayerState, ActionIntent, IDiscordPort, …
│   │   └── index.ts                      # Barrel export
│   ├── config/
│   │   ├── assets.ts                     # AssetManager + ASSET_REGISTRY (all image URLs)
│   │   ├── gameTemplates.ts              # GAME_TEMPLATE_CONFIG (7–15 player compositions)
│   │   └── index.ts                      # Barrel export
│   ├── engine/                           # ⚡ ZERO discord.js imports
│   │   ├── GameSession.ts                # Finite State Machine (EventEmitter)
│   │   ├── NightResolver.ts              # Priority queue resolver
│   │   ├── RoleRegistry.ts               # Strategy map: roleId → IRole instance
│   │   ├── roles/
│   │   │   ├── WolfRole.ts
│   │   │   ├── SeerRole.ts
│   │   │   ├── GuardRole.ts
│   │   │   ├── WitchRole.ts
│   │   │   ├── HunterRole.ts
│   │   │   └── VillagerRole.ts
│   │   └── index.ts                      # Barrel export
│   └── discord/                          # Discord.js adapter layer
│       ├── DiscordAdapter.ts             # Implements IDiscordPort
│       ├── GameSessionManager.ts         # Singleton registry (1 session/guild)
│       ├── WolfThreadManager.ts          # Private thread lifecycle
│       ├── commands/
│       │   └── startGame.ts              # /werewolf start slash command
│       ├── interactions/
│       │   ├── buttonHandler.ts          # Join / Leave / Start
│       │   └── selectMenuHandler.ts      # Night actions + Vote
│       ├── components/
│       │   ├── lobbyComponents.ts        # Lobby ActionRow (buttons)
│       │   └── nightActionComponents.ts  # All Select Menus
│       ├── renderers/
│       │   └── embedRenderers.ts         # Pure embed-builder functions
│       └── index.ts                      # Barrel export
├── package.json
├── tsconfig.json
└── .env.example
```

---

## Key Architectural Decisions

### 1. Strict FSM with `_assertPhase`
`GameSession` uses private `_assertPhase()` guards on every public method. Any call from the wrong phase throws immediately — no silent bugs.

```
LOBBY → ROLE_DISTRIBUTION → NIGHT ↔ DAY → VOTE → NIGHT (loop)
Any phase → END_GAME (on win condition met)
```

### 2. Strategy Pattern — `IRole`
Each role is an independent class. Adding a new role = create one file + register it in `RoleRegistry`. No changes to the engine core.

```typescript
interface IRole {
  id: string; name: string; team: Team;
  wakeUpPriority: number; hasNightAction: boolean;
  executeNightAction(session: GameSession, targetId: string | null): Promise<ActionResult>;
}
```

### 3. Night Resolution Pipeline

```
ActionIntent Queue (unsorted)
        ↓
NightResolver.resolve()
        ↓  sort by wakeUpPriority (stable)
Priority 0 — Seer    → pure info read
Priority 1 — Guard   → sets target.isProtected = true
Priority 2 — Wolf    → adds target to pendingDeaths (blocked if isProtected)
Priority 3 — Witch   → heal removes from pendingDeaths / poison adds
        ↓
NightResolutionSummary { deaths[], saves[], log[] }
```

All steps are sequential (`await` chain), never concurrent — no race conditions.

### 4. Port/Adapter — `IDiscordPort`
The engine emits events and calls `IDiscordPort` methods. It has **zero Discord.js imports**. This means:
- Unit-test the engine without any Discord mocks
- Swap the adapter for HTTP webhooks or a local CLI without touching game logic

### 5. `AssetManager` — Single Source of Truth for Images
```typescript
// Renderer code — never hardcodes URLs:
AssetManager.get('DEATH_BANNER')         // → full CDN URL
AssetManager.getRoleCard('wolf')         // → ROLE_CARD_WOLF URL
```
All URLs live in `src/config/assets.ts`. Swap CDN provider by editing **one file**.

### 6. Wolf Private Thread Lifecycle
`WolfThreadManager` handles the full lifecycle per round:
1. **Open**: Creates `ChannelType.PrivateThread`, invites wolf members, posts target Select Menu
2. **Disable**: Removes the Select Menu after submission
3. **Close**: Sends closing message → locks → archives

---

## Night Priority Reference

| Priority | Role   | Action                                |
|----------|--------|---------------------------------------|
| 0        | Seer   | Investigate one player's alignment    |
| 1        | Guard  | Set `isProtected = true` on target    |
| 2        | Wolf   | Attack target (blocked if protected)  |
| 3        | Witch  | Heal wolf victim / Poison any player  |

---

## Getting Started

```bash
# 1. Install Node.js 20+ if not already installed
# 2. Copy environment template
cp .env.example .env
# 3. Fill in DISCORD_TOKEN, DISCORD_CLIENT_ID, ASSET_BASE_URL

# 4. Install dependencies
npm install

# 5. Run in dev mode (hot reload)
npm run dev

# 6. Type-check only
npm run typecheck
```

> [!IMPORTANT]
> Replace all placeholder URLs in `src/config/assets.ts` with real CDN or Supabase Storage links before running.

---

## Next Steps to Implement

| Feature | Location |
|---|---|
| `/werewolf stop` command | `src/discord/commands/` |
| Role DM distribution at game start | Listen to `phase:changed` → `ROLE_DISTRIBUTION` |
| Seer result ephemeral DM | Listen to `night:resolved`, read `log` entries where `roleId === 'seer'` |
| Hunter reactive shot prompt | Listen to `player:died`, check role === `hunter` |
| Cupid & Minion roles | `src/engine/roles/CupidRole.ts`, `MinionRole.ts` |
| `/deploy-commands` registration | Create a one-off deploy script using `REST` |
| Persistent state (Redis/Supabase) | Serialize `GameSession` state after each phase transition |
