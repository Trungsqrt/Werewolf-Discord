// ============================================================
//  src/discord/components/nightActionComponents.ts
//  Builds ephemeral Select Menus for night action targeting.
//  Wolf thread target menu + per-role ephemeral menus.
// ============================================================

import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  type Snowflake,
} from 'discord.js';
import type { PlayerState } from '../../types/interfaces.js';

// ─────────────────────────────────────────────────────────────
//  Shared helper
// ─────────────────────────────────────────────────────────────

function buildPlayerOptions(
  alivePlayers: PlayerState[],
  excludeIds: string[] = [],
): StringSelectMenuOptionBuilder[] {
  return alivePlayers
    .filter((p) => !excludeIds.includes(p.userId))
    .map((p) =>
      new StringSelectMenuOptionBuilder()
        .setLabel(p.displayName)
        .setValue(p.userId)
        .setDescription(`Player ID: ${p.userId.slice(0, 8)}…`),
    );
}

// ─────────────────────────────────────────────────────────────
//  Wolf Target Select Menu
//  Sent inside the private Wolf thread.
// ─────────────────────────────────────────────────────────────

export const WOLF_TARGET_SELECT_ID = 'wolf_target_select';

export function buildWolfTargetMenu(
  alivePlayers: PlayerState[],
  wolfIds: Snowflake[],
): ActionRowBuilder<StringSelectMenuBuilder> {
  const options = buildPlayerOptions(alivePlayers, wolfIds);

  const menu = new StringSelectMenuBuilder()
    .setCustomId(WOLF_TARGET_SELECT_ID)
    .setPlaceholder('Choose tonight\'s victim…')
    .addOptions(options)
    .setMinValues(1)
    .setMaxValues(1);

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

// ─────────────────────────────────────────────────────────────
//  Seer Investigation Select Menu  (ephemeral)
// ─────────────────────────────────────────────────────────────

export const SEER_TARGET_SELECT_ID = 'seer_target_select';

export function buildSeerTargetMenu(
  alivePlayers: PlayerState[],
  seerId: Snowflake,
): ActionRowBuilder<StringSelectMenuBuilder> {
  const options = buildPlayerOptions(alivePlayers, [seerId]);

  const menu = new StringSelectMenuBuilder()
    .setCustomId(SEER_TARGET_SELECT_ID)
    .setPlaceholder('Who do you wish to investigate?')
    .addOptions(options);

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

// ─────────────────────────────────────────────────────────────
//  Guard Protection Select Menu  (ephemeral)
// ─────────────────────────────────────────────────────────────

export const GUARD_TARGET_SELECT_ID = 'guard_target_select';

export function buildGuardTargetMenu(
  alivePlayers: PlayerState[],
  lastProtectedId: string | null,
): ActionRowBuilder<StringSelectMenuBuilder> {
  const options = buildPlayerOptions(
    alivePlayers,
    lastProtectedId ? [lastProtectedId] : [],
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(GUARD_TARGET_SELECT_ID)
    .setPlaceholder('Choose someone to protect tonight…')
    .addOptions(options);

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

// ─────────────────────────────────────────────────────────────
//  Witch Action Select Menu  (ephemeral)
//  Option values are prefixed: "heal:<userId>" or "poison:<userId>"
// ─────────────────────────────────────────────────────────────

export const WITCH_ACTION_SELECT_ID = 'witch_action_select';

export function buildWitchActionMenu(
  alivePlayers: PlayerState[],
  wolfVictimId: string | null,
  witchId: Snowflake,
  healUsed: boolean,
  poisonUsed: boolean,
): ActionRowBuilder<StringSelectMenuBuilder> {
  const options: StringSelectMenuOptionBuilder[] = [];

  // Heal option — only if Witch still has potion AND there is a wolf victim
  if (!healUsed && wolfVictimId) {
    const victim = alivePlayers.find((p) => p.userId === wolfVictimId);
    if (victim) {
      options.push(
        new StringSelectMenuOptionBuilder()
          .setLabel(`💊 Heal ${victim.displayName}`)
          .setValue(`heal:${victim.userId}`)
          .setDescription("Save tonight's wolf victim."),
      );
    }
  }

  // Poison options — any alive player except the witch herself
  if (!poisonUsed) {
    alivePlayers
      .filter((p) => p.userId !== witchId)
      .forEach((p) => {
        options.push(
          new StringSelectMenuOptionBuilder()
            .setLabel(`☠️ Poison ${p.displayName}`)
            .setValue(`poison:${p.userId}`)
            .setDescription('Kill this player with your poison potion.'),
        );
      });
  }

  // Pass option
  options.push(
    new StringSelectMenuOptionBuilder()
      .setLabel('Do nothing tonight')
      .setValue('pass:none')
      .setDescription('Save your potions for later.'),
  );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(WITCH_ACTION_SELECT_ID)
    .setPlaceholder('Choose your action…')
    .addOptions(options);

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

// ─────────────────────────────────────────────────────────────
//  Day Vote Select Menu  (ephemeral, sent to each player)
// ─────────────────────────────────────────────────────────────

export const VOTE_SELECT_ID = 'day_vote_select';

export function buildVoteMenu(
  alivePlayers: PlayerState[],
  voterId: Snowflake,
): ActionRowBuilder<StringSelectMenuBuilder> {
  const options = buildPlayerOptions(alivePlayers, [voterId]);

  const menu = new StringSelectMenuBuilder()
    .setCustomId(VOTE_SELECT_ID)
    .setPlaceholder('Cast your vote — who is the wolf?')
    .addOptions(options);

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}
