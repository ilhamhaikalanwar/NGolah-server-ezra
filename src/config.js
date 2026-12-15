import 'dotenv/config';

export const config = {
  discordToken: process.env.DISCORD_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  guildId: process.env.DISCORD_GUILD_ID || '',
  animeChannelId: process.env.ANIME_CHANNEL_ID || '',
  movieChannelId: process.env.MOVIE_CHANNEL_ID || '',
  reportsChannelId: process.env.REPORTS_CHANNEL_ID || '',
  headAdminRoleId: process.env.HEAD_ADMIN_ROLE_ID || '',
  ticketChannelPrefixes: (process.env.TICKET_CHANNEL_PREFIXES || 'ticket-,tiket-,laporan-,report-')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean),
  tmdbApiKey: process.env.TMDB_API_KEY || '',
  timezone: process.env.TIMEZONE || 'Asia/Jakarta',
  animeCheckCron: process.env.ANIME_CHECK_CRON || '*/10 * * * *',
  animeDailyScheduleCron: process.env.ANIME_DAILY_SCHEDULE_CRON || '0 7 * * *',
  movieDailyScheduleCron: process.env.MOVIE_DAILY_SCHEDULE_CRON || '0 9 * * *',
  movieCheckCron: process.env.MOVIE_CHECK_CRON || '0 */6 * * *',
};

/**
 * Validate required environment variables before starting the bot.
 * @param {{ requireChannels?: boolean }} options
 */
export function validateConfig({ requireChannels = true } = {}) {
  const missing = [];
  if (!config.discordToken) missing.push('DISCORD_TOKEN');
  if (!config.clientId) missing.push('DISCORD_CLIENT_ID');

  if (requireChannels) {
    if (!config.animeChannelId) missing.push('ANIME_CHANNEL_ID');
    if (!config.movieChannelId) missing.push('MOVIE_CHANNEL_ID');
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
