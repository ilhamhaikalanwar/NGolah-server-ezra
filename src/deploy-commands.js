import { validateConfig } from './config.js';
import { registerSlashCommands } from './commands/register.js';

validateConfig({ requireChannels: false });

try {
  console.log('Mendaftarkan slash commands...');
  await registerSlashCommands();
} catch (error) {
  console.error('Gagal mendaftarkan slash command:', error);
  process.exit(1);
}
