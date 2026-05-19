// ============================================================
//  src/discord/interactions/selectMenuHandler.ts
//  Routes all StringSelectMenuInteraction events during night/vote.
// ============================================================

import { type StringSelectMenuInteraction } from 'discord.js';
import { GamePhase } from '../../types/enums.js';
import { GameSessionManager } from '../GameSessionManager.js';
import {
  WOLF_TARGET_SELECT_ID,
  SEER_TARGET_SELECT_ID,
  GUARD_TARGET_SELECT_ID,
  WITCH_ACTION_SELECT_ID,
  VOTE_SELECT_ID,
} from '../components/nightActionComponents.js';

export async function handleSelectMenuInteraction(
  interaction: StringSelectMenuInteraction,
): Promise<void> {
  if (!interaction.guildId) return;

  const manager = GameSessionManager.getInstance();
  const session = manager.getSession(interaction.guildId);

  if (!session) {
    await interaction.reply({ content: '❌ No active session.', ephemeral: true });
    return;
  }

  const selectedValue = interaction.values[0];
  if (!selectedValue) return;

  try {
    switch (interaction.customId) {
      // ── Wolf target selection ───────────────────────────
      case WOLF_TARGET_SELECT_ID: {
        await session.submitNightAction(interaction.user.id, selectedValue);
        await interaction.reply({
          content: `✅ Target locked in: <@${selectedValue}>. The pack has chosen.`,
          ephemeral: true,
        });
        break;
      }

      // ── Seer investigation ──────────────────────────────
      case SEER_TARGET_SELECT_ID: {
        await session.submitNightAction(interaction.user.id, selectedValue);
        // The actual seer result is delivered after NightResolver runs.
        await interaction.reply({
          content: '🔮 Your investigation has been submitted. Sleep now, Seer.',
          ephemeral: true,
        });
        break;
      }

      // ── Guard protection ────────────────────────────────
      case GUARD_TARGET_SELECT_ID: {
        await session.submitNightAction(interaction.user.id, selectedValue);
        await interaction.reply({
          content: `🛡️ You stand guard over <@${selectedValue}> tonight.`,
          ephemeral: true,
        });
        break;
      }

      // ── Witch action (heal:<id> or poison:<id> or pass:none) ──
      case WITCH_ACTION_SELECT_ID: {
        if (selectedValue === 'pass:none') {
          await interaction.reply({
            content: '🧙 You chose to do nothing tonight.',
            ephemeral: true,
          });
          break;
        }
        await session.submitNightAction(interaction.user.id, selectedValue);
        const [action] = selectedValue.split(':') as [string, string];
        await interaction.reply({
          content: action === 'heal'
            ? '💊 Your healing potion has been used.'
            : '☠️ Your poison potion has been used.',
          ephemeral: true,
        });
        break;
      }

      // ── Day vote ─────────────────────────────────────────
      case VOTE_SELECT_ID: {
        if (session.phase !== GamePhase.VOTE) {
          await interaction.reply({
            content: '❌ Voting is not currently open.',
            ephemeral: true,
          });
          break;
        }
        session.castVote(interaction.user.id, selectedValue);
        await interaction.reply({
          content: `🗳️ You voted to eliminate <@${selectedValue}>.`,
          ephemeral: true,
        });
        break;
      }

      default:
        break;
    }
  } catch (err) {
    await interaction.reply({
      content: `❌ ${(err as Error).message}`,
      ephemeral: true,
    });
  }
}
