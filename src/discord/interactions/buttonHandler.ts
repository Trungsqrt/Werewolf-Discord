// ============================================================
//  src/discord/interactions/buttonHandler.ts
//  Routes all ButtonInteraction events from the lobby.
// ============================================================

import { type ButtonInteraction } from 'discord.js';
import { LOBBY_BUTTON_IDS } from '../components/lobbyComponents.js';
import { GameSessionManager } from '../GameSessionManager.js';
import { renderLobbyEmbed } from '../renderers/embedRenderers.js';
import { buildLobbyActionRow } from '../components/lobbyComponents.js';

export async function handleButtonInteraction(
  interaction: ButtonInteraction,
): Promise<void> {
  if (!interaction.guildId) return;

  const manager = GameSessionManager.getInstance();
  const session = manager.getSession(interaction.guildId);

  if (!session) {
    await interaction.reply({
      content: '❌ No active game session found.',
      ephemeral: true,
    });
    return;
  }

  switch (interaction.customId) {
    case LOBBY_BUTTON_IDS.JOIN: {
      try {
        session.addPlayer(interaction.user.id, interaction.user.displayName);
        const embed = renderLobbyEmbed(session.players, session.hostUserId);
        const canStart = session.players.size >= 7;
        await interaction.update({
          embeds: [embed],
          components: [buildLobbyActionRow(canStart)],
        });
      } catch (err) {
        await interaction.reply({
          content: `❌ ${(err as Error).message}`,
          ephemeral: true,
        });
      }
      break;
    }

    case LOBBY_BUTTON_IDS.LEAVE: {
      try {
        session.removePlayer(interaction.user.id);
        const embed = renderLobbyEmbed(session.players, session.hostUserId);
        const canStart = session.players.size >= 7;
        await interaction.update({
          embeds: [embed],
          components: [buildLobbyActionRow(canStart)],
        });
      } catch (err) {
        await interaction.reply({
          content: `❌ ${(err as Error).message}`,
          ephemeral: true,
        });
      }
      break;
    }

    case LOBBY_BUTTON_IDS.START: {
      if (interaction.user.id !== session.hostUserId) {
        await interaction.reply({
          content: '❌ Only the host can start the game.',
          ephemeral: true,
        });
        return;
      }

      // Disable all lobby buttons immediately
      await interaction.update({ components: [] });

      try {
        await session.startGame();
      } catch (err) {
        await interaction.followUp({
          content: `❌ Could not start game: ${(err as Error).message}`,
          ephemeral: true,
        });
      }
      break;
    }

    default:
      break;
  }
}
