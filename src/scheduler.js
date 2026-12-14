import cron from 'node-cron';
import { config } from './config.js';
import { getAnimeSchedule, getRecentAnimeUpdates } from './services/animeService.js';
import { getLatestMovieAndSeriesUpdates, getMovieAndSeriesSchedule } from './services/movieService.js';
import {
  buildAnimeScheduleEmbed,
  buildAnimeUpdateEmbed,
  buildMovieScheduleEmbed,
  buildMovieUpdateEmbed,
} from './utils/embeds.js';
import { StateStore } from './utils/stateStore.js';

const store = new StateStore();

async function getTextChannel(client, channelId) {
  if (!channelId) return null;
  const channel = await client.channels.fetch(channelId).catch(() => null);
  return channel && channel.isTextBased() ? channel : null;
}

/**
 * Check for newly aired anime episodes and send notifications to ANIME_CHANNEL_ID.
 */
export async function checkAndNotifyAnimeUpdates(client) {
  const channel = await getTextChannel(client, config.animeChannelId);
  if (!channel) return;

  const updates = await getRecentAnimeUpdates(45);
  for (const item of updates) {
    if (store.has('notifiedAnimeEpisodes', item.scheduleId)) continue;
    await channel.send({ embeds: [buildAnimeUpdateEmbed(item)] });
    store.markNotified('notifiedAnimeEpisodes', item.scheduleId);
  }
}

/**
 * Send today's anime schedule (WIB) to ANIME_CHANNEL_ID.
 */
export async function sendDailyAnimeSchedule(client) {
  const channel = await getTextChannel(client, config.animeChannelId);
  if (!channel) return;

  const { dateStr, items } = await getAnimeSchedule(0);
  const embed = buildAnimeScheduleEmbed(dateStr, items, 'Hari Ini');
  await channel.send({ embeds: [embed] });
}

/**
 * Send daily Indonesia movie & series schedule to MOVIE_CHANNEL_ID.
 */
export async function sendDailyMovieSchedule(client) {
  if (!config.tmdbApiKey) return;
  const channel = await getTextChannel(client, config.movieChannelId);
  if (!channel) return;

  const schedule = await getMovieAndSeriesSchedule();
  const embed = buildMovieScheduleEmbed(schedule);
  await channel.send({ embeds: [embed] });
}

/**
 * Check for newly released/trending Indonesia movies & series and notify MOVIE_CHANNEL_ID.
 */
export async function checkAndNotifyMovieUpdates(client) {
  if (!config.tmdbApiKey) return;
  const channel = await getTextChannel(client, config.movieChannelId);
  if (!channel) return;

  const { movies, series } = await getLatestMovieAndSeriesUpdates();

  for (const movie of movies) {
    if (store.has('notifiedMovies', movie.id)) continue;
    await channel.send({ embeds: [buildMovieUpdateEmbed(movie)] });
    store.markNotified('notifiedMovies', movie.id);
  }

  for (const show of series) {
    if (store.has('notifiedSeries', show.id)) continue;
    await channel.send({ embeds: [buildMovieUpdateEmbed(show)] });
    store.markNotified('notifiedSeries', show.id);
  }
}

/**
 * Start all background cron jobs in Asia/Jakarta timezone.
 */
export function startScheduler(client) {
  const tz = { timezone: config.timezone };

  cron.schedule(
    config.animeCheckCron,
    () => {
      checkAndNotifyAnimeUpdates(client).catch((err) =>
        console.error('[Scheduler] Anime update check error:', err.message),
      );
    },
    tz,
  );

  cron.schedule(
    config.animeDailyScheduleCron,
    () => {
      sendDailyAnimeSchedule(client).catch((err) =>
        console.error('[Scheduler] Daily anime schedule error:', err.message),
      );
    },
    tz,
  );

  cron.schedule(
    config.movieDailyScheduleCron,
    () => {
      sendDailyMovieSchedule(client).catch((err) =>
        console.error('[Scheduler] Daily movie schedule error:', err.message),
      );
    },
    tz,
  );

  cron.schedule(
    config.movieCheckCron,
    () => {
      checkAndNotifyMovieUpdates(client).catch((err) =>
        console.error('[Scheduler] Movie update check error:', err.message),
      );
    },
    tz,
  );

  console.log(`[Scheduler] Aktif dengan timezone ${config.timezone}`);
}
