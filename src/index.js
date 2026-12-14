import { Client, Events, GatewayIntentBits } from 'discord.js';
import { config, validateConfig } from './config.js';
import { commandMap } from './commands/index.js';
import { registerSlashCommands } from './commands/register.js';
import { startScheduler } from './scheduler.js';
import { startHealthServer } from './utils/healthServer.js';

validateConfig();

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
});

startHealthServer(client);

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Bot login sebagai ${readyClient.user.tag}`);

  if (process.env.AUTO_DEPLOY_COMMANDS !== 'false') {
    try {
      await registerSlashCommands();
    } catch (error) {
      console.error('[Commands] Auto-register gagal:', error.message);
    }
  }

  startScheduler(readyClient);
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const command = commandMap.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (error) {
    console.error(`Error menjalankan /${interaction.commandName}:`, error);
    const message = 'Terjadi kesalahan saat mengambil data. Pastikan API key / koneksi sudah benar.';
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({ content: message }).catch(() => {});
    } else {
      await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
    }
  }
});

client.login(config.discordToken);
