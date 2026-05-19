// ============================================================
//  src/discord/commands/startGame.ts
//  Slash command: /werewolf start
//  Creates a new GameSession, posts the lobby embed + buttons.
// ============================================================

import {
  type ChatInputCommandInteraction,
  SlashCommandBuilder,
  type TextChannel,
} from 'discord.js';
import { GameSessionManager } from '../GameSessionManager.js';
import { DiscordAdapter } from '../DiscordAdapter.js';
import { renderLobbyEmbed } from '../renderers/embedRenderers.js';
import { buildLobbyActionRow } from '../components/lobbyComponents.js';

export const data = new SlashCommandBuilder()
  .setName('werewolf')
  .setDescription('Werewolf game commands')
  .addSubcommand((sub) =>
    sub.setName('start').setDescription('Start a new Werewolf game lobby'),
  );

export async function execute(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  if (!interaction.guildId) {
    await interaction.reply({
      content: '❌ This command must be used inside a server.',
      ephemeral: true,
    });
    return;
  }

  const manager = GameSessionManager.getInstance();

  if (manager.hasSession(interaction.guildId)) {
    await interaction.reply({
      content: '❌ A game is already running in this server. Use `/werewolf stop` to end it first.',
      ephemeral: true,
    });
    return;
  }

  const discordPort = new DiscordAdapter(
    interaction.client,
    interaction.channelId,
  );

  const session = manager.createSession({
    guildId: interaction.guildId,
    hostUserId: interaction.user.id,
    discordPort,
  });

  // Host auto-joins
  session.addPlayer(interaction.user.id, interaction.user.displayName);

  const lobbyEmbed = renderLobbyEmbed(session.players, interaction.user.id);
  const actionRow = buildLobbyActionRow(false);

  await interaction.reply({
    embeds: [lobbyEmbed],
    components: [actionRow],
  });
}
