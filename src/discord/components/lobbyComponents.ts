// ============================================================
//  src/discord/components/lobbyComponents.ts
//  Builds the Discord.js v14 ActionRow components for the Lobby.
// ============================================================

import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';

/** Custom IDs used in the interaction handler to identify buttons. */
export const LOBBY_BUTTON_IDS = {
  JOIN:  'lobby_join',
  LEAVE: 'lobby_leave',
  START: 'lobby_start',
} as const;

/**
 * Creates the action row with Join / Leave / Start buttons.
 * @param canStart Whether the Start button should be enabled (≥7 players).
 */
export function buildLobbyActionRow(
  canStart: boolean,
): ActionRowBuilder<ButtonBuilder> {
  const joinButton = new ButtonBuilder()
    .setCustomId(LOBBY_BUTTON_IDS.JOIN)
    .setLabel('Join Game')
    .setEmoji('🙋')
    .setStyle(ButtonStyle.Primary);

  const leaveButton = new ButtonBuilder()
    .setCustomId(LOBBY_BUTTON_IDS.LEAVE)
    .setLabel('Leave')
    .setEmoji('🚪')
    .setStyle(ButtonStyle.Secondary);

  const startButton = new ButtonBuilder()
    .setCustomId(LOBBY_BUTTON_IDS.START)
    .setLabel('Start Game')
    .setEmoji('▶️')
    .setStyle(ButtonStyle.Success)
    .setDisabled(!canStart);

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    joinButton,
    leaveButton,
    startButton,
  );
}
