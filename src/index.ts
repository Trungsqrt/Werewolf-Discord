// ============================================================
//  src/index.ts  —  Bot Entry Point
//  Boots the Discord.js client and wires up all event handlers.
// ============================================================

import 'dotenv/config';
import {
  Client,
  GatewayIntentBits,
  Events,
  type Interaction,
} from 'discord.js';
import { handleButtonInteraction } from './discord/interactions/buttonHandler.js';
import { handleSelectMenuInteraction } from './discord/interactions/selectMenuHandler.js';
import * as startGameCommand from './discord/commands/startGame.js';

// ─────────────────────────────────────────────────────────────
//  Client bootstrap
// ─────────────────────────────────────────────────────────────

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
});

// ─────────────────────────────────────────────────────────────
//  Ready
// ─────────────────────────────────────────────────────────────

client.once(Events.ClientReady, (c) => {
  console.log(`✅ Logged in as ${c.user.tag}`);
  console.log(`   Serving ${c.guilds.cache.size} guild(s).`);
});

// ─────────────────────────────────────────────────────────────
//  Interaction Router
// ─────────────────────────────────────────────────────────────

client.on(Events.InteractionCreate, async (interaction: Interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === 'werewolf') {
        await startGameCommand.execute(interaction);
      }
      return;
    }

    if (interaction.isButton()) {
      await handleButtonInteraction(interaction);
      return;
    }

    if (interaction.isStringSelectMenu()) {
      await handleSelectMenuInteraction(interaction);
      return;
    }
  } catch (err) {
    console.error('[InteractionCreate] Unhandled error:', err);
  }
});

// ─────────────────────────────────────────────────────────────
//  Login
// ─────────────────────────────────────────────────────────────

const token = process.env['DISCORD_TOKEN'];
if (!token) {
  throw new Error('DISCORD_TOKEN is not set in environment variables.');
}

client.login(token);
