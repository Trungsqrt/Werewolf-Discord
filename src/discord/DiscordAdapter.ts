// ============================================================
//  src/discord/DiscordAdapter.ts
//  Implements IDiscordPort — bridges engine events to Discord.js v14.
//  This is the ONLY file that imports discord.js in the engine flow.
// ============================================================

import {
  Client,
  TextChannel,
  EmbedBuilder,
  type Snowflake,
} from 'discord.js';
import { GamePhase, WinCondition } from '../types/enums.js';
import type { IDiscordPort, NightResolutionSummary } from '../types/interfaces.js';
import { AssetManager } from '../config/assets.js';
import { renderNightResolutionEmbed, renderVictoryEmbed } from './renderers/embedRenderers.js';

export class DiscordAdapter implements IDiscordPort {
  constructor(
    private readonly client: Client,
    private readonly gameChannelId: Snowflake,
  ) {}

  private get channel(): TextChannel {
    const ch = this.client.channels.cache.get(this.gameChannelId);
    if (!ch?.isTextBased()) throw new Error('Game channel not found or not text-based.');
    return ch as TextChannel;
  }

  async broadcastToGame(_guildId: string, message: string): Promise<void> {
    await this.channel.send(message);
  }

  async sendToUser(userId: string, message: string): Promise<void> {
    const user = await this.client.users.fetch(userId);
    await user.send(message);
  }

  async onPhaseChanged(_guildId: string, newPhase: GamePhase): Promise<void> {
    const bannerMap: Partial<Record<GamePhase, string>> = {
      [GamePhase.NIGHT]: AssetManager.get('BANNER_NIGHT'),
      [GamePhase.DAY]:   AssetManager.get('BANNER_DAY'),
      [GamePhase.VOTE]:  AssetManager.get('BANNER_VOTE'),
      [GamePhase.LOBBY]: AssetManager.get('BANNER_LOBBY'),
    };

    const embed = new EmbedBuilder()
      .setColor(newPhase === GamePhase.NIGHT ? 0x1a1a2e : 0xf5c518)
      .setTitle(`Phase: ${newPhase}`)
      .setImage(bannerMap[newPhase] ?? null)
      .setTimestamp();

    await this.channel.send({ embeds: [embed] });
  }

  async onNightResolved(_guildId: string, summary: NightResolutionSummary): Promise<void> {
    const embed = renderNightResolutionEmbed(summary);
    await this.channel.send({ embeds: [embed] });
  }

  async onGameEnd(_guildId: string, condition: WinCondition): Promise<void> {
    const embed = renderVictoryEmbed(condition);
    await this.channel.send({ embeds: [embed] });
  }
}
