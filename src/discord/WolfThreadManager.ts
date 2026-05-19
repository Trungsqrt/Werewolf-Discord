// ============================================================
//  src/discord/WolfThreadManager.ts
//  Creates, manages, and archives a private thread for the Wolf team.
// ============================================================

import {
  type Guild,
  type TextChannel,
  ChannelType,
  EmbedBuilder,
  type ThreadChannel,
} from 'discord.js';
import type { PlayerState } from '../types/interfaces.js';
import { AssetManager } from '../config/assets.js';
import { buildWolfTargetMenu } from './components/nightActionComponents.js';

export class WolfThreadManager {
  private _thread: ThreadChannel | null = null;
  private _messageId: string | null = null;

  /**
   * Creates a private thread visible only to wolf members.
   * Must be called at the start of each NIGHT phase.
   */
  async openThread(
    guild: Guild,
    parentChannel: TextChannel,
    wolfPlayers: PlayerState[],
    alivePlayers: PlayerState[],
    round: number,
  ): Promise<void> {
    // Create a private thread (invisible to non-invited members)
    this._thread = await parentChannel.threads.create({
      name: `🐺 Wolf Den — Round ${round}`,
      type: ChannelType.PrivateThread,
      invitable: false,
      reason: 'Werewolf game — private wolf coordination thread',
    });

    // Invite wolf members
    for (const wolf of wolfPlayers) {
      await this._thread.members.add(wolf.userId);
    }

    // Build the target menu
    const wolfIds = wolfPlayers.map((w) => w.userId);
    const targetMenu = buildWolfTargetMenu(alivePlayers, wolfIds);

    const embed = new EmbedBuilder()
      .setColor(0xed4245)
      .setTitle('🌙  Choose Your Victim')
      .setDescription(
        'Discuss with your pack and choose one villager to eliminate tonight.\n'
        + 'You have until the night phase ends.',
      )
      .setImage(AssetManager.get('ROLE_CARD_WOLF'))
      .setTimestamp();

    const msg = await this._thread.send({
      embeds: [embed],
      components: [targetMenu],
    });

    this._messageId = msg.id;
  }

  /**
   * Archives and locks the wolf thread at the end of NIGHT phase.
   * Clean-up prevents wolf chat history from accumulating between rounds.
   */
  async closeThread(): Promise<void> {
    if (!this._thread) return;

    await this._thread.send({
      content: '🔒 Night has ended. This thread is now archived.',
    });

    await this._thread.setLocked(true);
    await this._thread.setArchived(true);

    this._thread = null;
    this._messageId = null;
  }

  /** Disable the select menu after the wolf submits their action. */
  async disableTargetMenu(): Promise<void> {
    if (!this._thread || !this._messageId) return;

    const msg = await this._thread.messages.fetch(this._messageId);
    await msg.edit({ components: [] });
  }

  get thread(): ThreadChannel | null {
    return this._thread;
  }
}
