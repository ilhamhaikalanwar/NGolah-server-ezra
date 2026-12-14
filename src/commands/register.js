import { REST, Routes } from 'discord.js';
import { config } from '../config.js';
import { commands } from './index.js';

/**
 * Register slash commands to Discord (guild-specific if DISCORD_GUILD_ID is set, else global).
 */
export async function registerSlashCommands() {
  const rest = new REST({ version: '10' }).setToken(config.discordToken);
  const body = commands.map((cmd) => cmd.data.toJSON());

  if (config.guildId) {
    await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
    console.log(`[Commands] ${body.length} slash command terdaftar di guild ${config.guildId}.`);
  } else {
    await rest.put(Routes.applicationCommands(config.clientId), { body });
    console.log(`[Commands] ${body.length} slash command terdaftar secara global.`);
  }
}
