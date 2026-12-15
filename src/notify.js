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
import { getDateStringInTz } from './utils/time.js';

const store = new StateStore();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function hasTarget(target) {
  return Boolean(target.webhookUrl || (process.env.DISCORD_TOKEN && target.channelId));
}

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

async function runAnimeSchedule({ force = false } = {}) {
  const target = getAnimeTarget();
  if (!hasTarget(target)) {
    console.log('[Notify] Target anime belum dikonfigurasi, skip.');
    return;
  }

  const todayWib = getDateStringInTz(0, 'Asia/Jakarta');
  if (!force && store.getDateMark('lastAnimeScheduleDate') === todayWib) {
    return;
  }

  const { dateStr, items } = await getAnimeSchedule(0);
  await sendEmbeds({ ...target, embeds: [buildAnimeScheduleEmbed(dateStr, items, 'Hari Ini')] });
  store.setDateMark('lastAnimeScheduleDate', todayWib);
  console.log(`[Notify] Jadwal anime harian (${dateStr}) terkirim.`);
}

async function runAnimeUpdates() {
  const target = getAnimeTarget();
  if (!hasTarget(target)) {
    console.log('[Notify] Target anime belum dikonfigurasi, skip.');
    return;
  }

  // Ensure daily anime schedule is sent even if GitHub Actions skipped the morning cron
  await runAnimeSchedule({ force: false });

  const updates = await getRecentAnimeUpdates(240);
  let sent = 0;

  for (const item of updates) {
    if (store.has('notifiedAnimeEpisodes', item.scheduleId)) continue;
    await sendEmbeds({ ...target, embeds: [buildAnimeUpdateEmbed(item)] });
    store.markNotified('notifiedAnimeEpisodes', item.scheduleId);
    sent += 1;
    await sleep(600);
  }
  console.log(`[Notify] Anime updates selesai: ${sent} notif dikirim.`);
}

async function runMovieSchedule({ force = false } = {}) {
  if (!process.env.TMDB_API_KEY) {
    console.log('[Notify] TMDB_API_KEY kosong, skip movie schedule.');
    return;
  }
  const target = getMovieTarget();
  if (!hasTarget(target)) {
    console.log('[Notify] Target film belum dikonfigurasi, skip.');
    return;
  }

  const todayWib = getDateStringInTz(0, 'Asia/Jakarta');
  if (!force && store.getDateMark('lastMovieScheduleDate') === todayWib) {
    return;
  }

  const schedule = await getMovieAndSeriesSchedule();
  await sendEmbeds({ ...target, embeds: [buildMovieScheduleEmbed(schedule)] });
  store.setDateMark('lastMovieScheduleDate', todayWib);
  console.log(`[Notify] Jadwal film & series (${schedule.todayStr}) terkirim.`);
}

async function runMovieUpdates() {
  if (!process.env.TMDB_API_KEY) {
    console.log('[Notify] TMDB_API_KEY kosong, skip movie updates.');
    return;
  }
  const target = getMovieTarget();
  if (!hasTarget(target)) {
    console.log('[Notify] Target film belum dikonfigurasi, skip.');
    return;
  }

  // Ensure daily movie schedule is sent even if GitHub Actions skipped the morning cron
  await runMovieSchedule({ force: false });

  const { movies, series } = await getLatestMovieAndSeriesUpdates();
  let sent = 0;

  for (const movie of movies) {
    if (store.has('notifiedMovies', movie.id)) continue;
    await sendEmbeds({ ...target, embeds: [buildMovieUpdateEmbed(movie)] });
    store.markNotified('notifiedMovies', movie.id);
    sent += 1;
    await sleep(600);
  }

  for (const show of series) {
    if (store.has('notifiedSeries', show.id)) continue;
    await sendEmbeds({ ...target, embeds: [buildMovieUpdateEmbed(show)] });
    store.markNotified('notifiedSeries', show.id);
    sent += 1;
    await sleep(600);
  }

  console.log(`[Notify] Movie & series updates selesai: ${sent} notif dikirim.`);
}

const modeArg = process.argv.find((arg) => arg.startsWith('--mode='))?.split('=')[1] || 'auto';

const runners = {
  auto: [runAnimeUpdates, runMovieUpdates],
  'anime-updates': [runAnimeUpdates],
  'anime-schedule': [() => runAnimeSchedule({ force: true })],
  'movie-updates': [runMovieUpdates],
  'movie-schedule': [() => runMovieSchedule({ force: true })],
  all: [
    () => runAnimeSchedule({ force: true }),
    runAnimeUpdates,
    () => runMovieSchedule({ force: true }),
    runMovieUpdates,
  ],
};

const selected = runners[modeArg];
if (!selected) {
  console.error(`Mode tidak dikenal: ${modeArg}. Pilih: ${Object.keys(runners).join(', ')}`);
  process.exit(1);
}

for (const fn of selected) {
  await fn();
}
