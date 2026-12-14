import 'dotenv/config';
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

/**
 * Send Discord embed(s) via Webhook URL (preferred) or Bot REST API fallback.
 * @param {{ webhookUrl?: string, channelId?: string, embeds: import('discord.js').EmbedBuilder[] }} target
 */
async function sendEmbeds({ webhookUrl, channelId, embeds }) {
  const payload = {
    embeds: embeds.map((e) => e.toJSON()),
  };

  if (webhookUrl) {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Discord Webhook error: ${res.status} ${await res.text()}`);
    }
    return;
  }

  const botToken = process.env.DISCORD_TOKEN;
  if (botToken && channelId) {
    const res = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bot ${botToken}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Discord REST API error: ${res.status} ${await res.text()}`);
    }
    return;
  }

  throw new Error(
    'Target Discord belum dikonfigurasi. Isi ANIME_WEBHOOK_URL / MOVIE_WEBHOOK_URL (atau DISCORD_TOKEN + CHANNEL_ID).',
  );
}

function getAnimeTarget() {
  return {
    webhookUrl: process.env.ANIME_WEBHOOK_URL || '',
    channelId: process.env.ANIME_CHANNEL_ID || '',
  };
}

function getMovieTarget() {
  return {
    webhookUrl: process.env.MOVIE_WEBHOOK_URL || '',
    channelId: process.env.MOVIE_CHANNEL_ID || '',
  };
}

async function runAnimeUpdates() {
  const target = getAnimeTarget();
  const updates = await getRecentAnimeUpdates(45);
  let sent = 0;

  for (const item of updates) {
    if (store.has('notifiedAnimeEpisodes', item.scheduleId)) continue;
    await sendEmbeds({ ...target, embeds: [buildAnimeUpdateEmbed(item)] });
    store.markNotified('notifiedAnimeEpisodes', item.scheduleId);
    sent += 1;
  }
  console.log(`[Notify] Anime updates selesai: ${sent} notif dikirim.`);
}

async function runAnimeSchedule() {
  const target = getAnimeTarget();
  const { dateStr, items } = await getAnimeSchedule(0);
  await sendEmbeds({ ...target, embeds: [buildAnimeScheduleEmbed(dateStr, items, 'Hari Ini')] });
  console.log(`[Notify] Jadwal anime harian (${dateStr}) terkirim.`);
}

async function runMovieUpdates() {
  if (!process.env.TMDB_API_KEY) {
    console.log('[Notify] TMDB_API_KEY kosong, skip movie updates.');
    return;
  }
  const target = getMovieTarget();
  const { movies, series } = await getLatestMovieAndSeriesUpdates();
  let sent = 0;

  for (const movie of movies) {
    if (store.has('notifiedMovies', movie.id)) continue;
    await sendEmbeds({ ...target, embeds: [buildMovieUpdateEmbed(movie)] });
    store.markNotified('notifiedMovies', movie.id);
    sent += 1;
  }

  for (const show of series) {
    if (store.has('notifiedSeries', show.id)) continue;
    await sendEmbeds({ ...target, embeds: [buildMovieUpdateEmbed(show)] });
    store.markNotified('notifiedSeries', show.id);
    sent += 1;
  }

  console.log(`[Notify] Movie & series updates selesai: ${sent} notif dikirim.`);
}

async function runMovieSchedule() {
  if (!process.env.TMDB_API_KEY) {
    console.log('[Notify] TMDB_API_KEY kosong, skip movie schedule.');
    return;
  }
  const target = getMovieTarget();
  const schedule = await getMovieAndSeriesSchedule();
  await sendEmbeds({ ...target, embeds: [buildMovieScheduleEmbed(schedule)] });
  console.log(`[Notify] Jadwal film & series (${schedule.todayStr}) terkirim.`);
}

const modeArg = process.argv.find((arg) => arg.startsWith('--mode='))?.split('=')[1] || 'all';

const runners = {
  'anime-updates': [runAnimeUpdates],
  'anime-schedule': [runAnimeSchedule],
  'movie-updates': [runMovieUpdates],
  'movie-schedule': [runMovieSchedule],
  all: [runAnimeUpdates, runAnimeSchedule, runMovieUpdates, runMovieSchedule],
};

const selected = runners[modeArg];
if (!selected) {
  console.error(`Mode tidak dikenal: ${modeArg}. Pilih: ${Object.keys(runners).join(', ')}`);
  process.exit(1);
}

for (const fn of selected) {
  await fn();
}
