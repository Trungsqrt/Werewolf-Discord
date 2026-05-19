// ============================================================
//  src/discord/renderers/embedRenderers.ts
//  Pure embed-builder functions — no game-engine state mutation.
//  All image URLs sourced from AssetManager, never hardcoded.
// ============================================================

import {
  EmbedBuilder,
  type APIEmbedField,
} from 'discord.js';
import { WinCondition } from '../../types/enums.js';
import type { NightResolutionSummary, PlayerState } from '../../types/interfaces.js';
import { AssetManager } from '../../config/assets.js';

// ─────────────────────────────────────────────────────────────
//  Lobby Embed
// ─────────────────────────────────────────────────────────────

export function renderLobbyEmbed(
  players: ReadonlyMap<string, PlayerState>,
  hostId: string,
): EmbedBuilder {
  const playerList =
    [...players.values()]
      .map((p, i) => `${i + 1}. <@${p.userId}>`)
      .join('\n') || '_No players yet — be the first to join!_';

  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('🐺  Werewolf — Game Lobby')
    .setDescription(
      'A game of deception, deduction, and survival.\n'
      + 'Click **Join** to enter the village. Minimum **7 players** required.',
    )
    .setThumbnail(AssetManager.get('GAME_THUMBNAIL'))
    .setImage(AssetManager.get('BANNER_LOBBY'))
    .addFields(
      {
        name: `Players (${players.size}/15)`,
        value: playerList,
        inline: false,
      },
      {
        name: 'Host',
        value: `<@${hostId}>`,
        inline: true,
      },
      {
        name: 'Status',
        value: players.size >= 7 ? '✅ Ready to start' : `⏳ Waiting for ${7 - players.size} more`,
        inline: true,
      },
    )
    .setFooter({
      text: 'Werewolf Bot',
      iconURL: AssetManager.get('BOT_AVATAR'),
    })
    .setTimestamp();
}

// ─────────────────────────────────────────────────────────────
//  Role Card Embed  (sent ephemerally to each player)
// ─────────────────────────────────────────────────────────────

export function renderRoleCardEmbed(player: PlayerState): EmbedBuilder {
  if (!player.roleId) {
    return new EmbedBuilder().setDescription('No role assigned yet.');
  }

  const roleImageUrl = AssetManager.getRoleCard(player.roleId);

  // Role flavour text is pulled from the role description in production;
  // shown here as a placeholder for illustration.
  return new EmbedBuilder()
    .setColor(0x2b2d31)
    .setTitle(`🃏  Your Role: ${player.roleId.toUpperCase()}`)
    .setDescription(
      `Welcome to the village, **${player.displayName}**!\n\n`
      + 'This message is visible only to you. Guard your identity carefully.',
    )
    .setImage(roleImageUrl)
    .setFooter({ text: 'This message is ephemeral — only you can see it.' })
    .setTimestamp();
}

// ─────────────────────────────────────────────────────────────
//  Night Resolution Embed
// ─────────────────────────────────────────────────────────────

export function renderNightResolutionEmbed(
  summary: NightResolutionSummary,
): EmbedBuilder {
  const hasDeath = summary.deaths.length > 0;
  const hasSave  = summary.saves.length > 0;

  const deathField: APIEmbedField = {
    name: '☠️  Fallen this night',
    value: hasDeath
      ? summary.deaths.map((id) => `<@${id}>`).join(', ')
      : '_Nobody died tonight — a miracle!_',
    inline: false,
  };

  const saveField: APIEmbedField = {
    name: '🛡️  Saved from death',
    value: hasSave
      ? summary.saves.map((id) => `<@${id}>`).join(', ')
      : '_No saves._',
    inline: false,
  };

  const bannerUrl = hasDeath
    ? AssetManager.get('DEATH_BANNER')
    : AssetManager.get('NO_DEATH_BANNER');

  return new EmbedBuilder()
    .setColor(hasDeath ? 0xed4245 : 0x57f287)
    .setTitle(`🌙  Night ${summary.round} — Dawn Breaks`)
    .setImage(bannerUrl)
    .addFields(deathField, saveField)
    .setTimestamp();
}

// ─────────────────────────────────────────────────────────────
//  Victory Screen Embed
// ─────────────────────────────────────────────────────────────

export function renderVictoryEmbed(condition: WinCondition): EmbedBuilder {
  const config: Record<WinCondition, { color: number; title: string; assetKey: Parameters<typeof AssetManager.get>[0] }> = {
    [WinCondition.VILLAGERS_WIN]: {
      color: 0x57f287,
      title: '🏆  The Village Triumphs!',
      assetKey: 'VICTORY_SCREEN_VILLAGERS',
    },
    [WinCondition.WOLVES_WIN]: {
      color: 0xed4245,
      title: '🐺  The Wolves Devour All!',
      assetKey: 'VICTORY_SCREEN_WOLVES',
    },
    [WinCondition.NEUTRAL_WIN]: {
      color: 0xfee75c,
      title: '⚖️  The Neutrals Prevail!',
      assetKey: 'VICTORY_SCREEN_NEUTRAL',
    },
    [WinCondition.NONE]: {
      color: 0x99aab5,
      title: 'Game Over',
      assetKey: 'GAME_THUMBNAIL',
    },
  };

  const { color, title, assetKey } = config[condition];

  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setImage(AssetManager.get(assetKey))
    .setTimestamp();
}
