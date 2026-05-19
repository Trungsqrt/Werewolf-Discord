// ============================================================
//  src/config/assets.ts
//  Centralised asset registry — all image URLs in ONE place.
//  UI renderers MUST source URLs from here, never hardcode them.
// ============================================================

/** Unique string keys for every image asset used in embeds. */
export type AssetKey =
  // ── Role Cards ──────────────────────────────────────────
  | 'ROLE_CARD_WOLF'
  | 'ROLE_CARD_SEER'
  | 'ROLE_CARD_GUARD'
  | 'ROLE_CARD_WITCH'
  | 'ROLE_CARD_HUNTER'
  | 'ROLE_CARD_CUPID'
  | 'ROLE_CARD_MINION'
  | 'ROLE_CARD_VILLAGER'
  // ── Phase Banners ────────────────────────────────────────
  | 'BANNER_NIGHT'
  | 'BANNER_DAY'
  | 'BANNER_VOTE'
  | 'BANNER_LOBBY'
  // ── Event Banners ────────────────────────────────────────
  | 'DEATH_BANNER'
  | 'SAVE_BANNER'
  | 'NO_DEATH_BANNER'
  // ── Victory / Defeat Screens ─────────────────────────────
  | 'VICTORY_SCREEN_VILLAGERS'
  | 'VICTORY_SCREEN_WOLVES'
  | 'VICTORY_SCREEN_NEUTRAL'
  // ── UI Decorations ───────────────────────────────────────
  | 'BOT_AVATAR'
  | 'GAME_THUMBNAIL';

/**
 * Maps every AssetKey to a fully-qualified public image URL.
 * Swap Discord CDN links for Supabase Storage or any CDN at will.
 *
 * ⚠️  Replace placeholder URLs before deploying to production.
 */
export const ASSET_REGISTRY: Readonly<Record<AssetKey, string>> = {
  // Role cards
  ROLE_CARD_WOLF:      'https://your-cdn.example.com/assets/roles/wolf.png',
  ROLE_CARD_SEER:      'https://your-cdn.example.com/assets/roles/seer.png',
  ROLE_CARD_GUARD:     'https://your-cdn.example.com/assets/roles/guard.png',
  ROLE_CARD_WITCH:     'https://your-cdn.example.com/assets/roles/witch.png',
  ROLE_CARD_HUNTER:    'https://your-cdn.example.com/assets/roles/hunter.png',
  ROLE_CARD_CUPID:     'https://your-cdn.example.com/assets/roles/cupid.png',
  ROLE_CARD_MINION:    'https://your-cdn.example.com/assets/roles/minion.png',
  ROLE_CARD_VILLAGER:  'https://your-cdn.example.com/assets/roles/villager.png',

  // Phase banners
  BANNER_LOBBY:  'https://your-cdn.example.com/assets/banners/lobby.png',
  BANNER_NIGHT:  'https://your-cdn.example.com/assets/banners/night.png',
  BANNER_DAY:    'https://your-cdn.example.com/assets/banners/day.png',
  BANNER_VOTE:   'https://your-cdn.example.com/assets/banners/vote.png',

  // Event banners
  DEATH_BANNER:    'https://your-cdn.example.com/assets/events/death.png',
  SAVE_BANNER:     'https://your-cdn.example.com/assets/events/save.png',
  NO_DEATH_BANNER: 'https://your-cdn.example.com/assets/events/no_death.png',

  // Victory screens
  VICTORY_SCREEN_VILLAGERS: 'https://your-cdn.example.com/assets/victory/villagers.png',
  VICTORY_SCREEN_WOLVES:    'https://your-cdn.example.com/assets/victory/wolves.png',
  VICTORY_SCREEN_NEUTRAL:   'https://your-cdn.example.com/assets/victory/neutral.png',

  // UI decorations
  BOT_AVATAR:     'https://your-cdn.example.com/assets/ui/bot_avatar.png',
  GAME_THUMBNAIL: 'https://your-cdn.example.com/assets/ui/thumbnail.png',
};

// ─────────────────────────────────────────────────────────────
//  AssetManager  —  Typed accessor with fallback guard
// ─────────────────────────────────────────────────────────────

export class AssetManager {
  private static readonly FALLBACK_URL =
    'https://your-cdn.example.com/assets/ui/placeholder.png';

  /**
   * Retrieve a URL by key. Returns a fallback if the key is missing
   * (prevents broken embed images in production).
   */
  static get(key: AssetKey): string {
    return ASSET_REGISTRY[key] ?? AssetManager.FALLBACK_URL;
  }

  /**
   * Convenience: get the role-card URL for a given role ID.
   * Silently returns the VILLAGER card for unknown roles.
   */
  static getRoleCard(roleId: string): string {
    const key = `ROLE_CARD_${roleId.toUpperCase()}` as AssetKey;
    return ASSET_REGISTRY[key] ?? ASSET_REGISTRY['ROLE_CARD_VILLAGER'];
  }
}
