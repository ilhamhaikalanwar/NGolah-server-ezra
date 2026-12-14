import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { extractStreamingPlatforms } from '../src/services/animeService.js';
import { formatWibTime, getWibDayRange } from '../src/utils/time.js';
import { StateStore } from '../src/utils/stateStore.js';
import { buildAnimeScheduleEmbed, buildAnimeUpdateEmbed, buildMovieScheduleEmbed } from '../src/utils/embeds.js';
import { commandMap } from '../src/commands/index.js';

test('formatWibTime formats Unix timestamp in Asia/Jakarta (UTC+7)', () => {
  // 2026-12-14T12:00:00Z = 19:00 WIB
  const ts = Math.floor(Date.parse('2026-12-14T12:00:00Z') / 1000);
  const formatted = formatWibTime(ts);
  assert.match(formatted, /^19[:.]00$/);
});

test('getWibDayRange returns 24-hour range in seconds', () => {
  const { start, end, dateStr } = getWibDayRange(0);
  assert.match(dateStr, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(end - start, 86399);
});

test('extractStreamingPlatforms detects Indonesian legal platforms', () => {
  const links = [
    { site: 'Bilibili', url: 'https://www.bilibili.tv/en/play/123', type: 'STREAMING' },
    { site: 'YouTube', url: 'https://youtube.com/@MuseIndonesia', type: 'STREAMING' },
    { site: 'Official Site', url: 'https://example.com', type: 'INFO' },
  ];
  const platforms = extractStreamingPlatforms(links);
  assert.ok(platforms.includes('Bstation (Bilibili)'));
  assert.ok(platforms.includes('Muse Indonesia'));
  assert.equal(platforms.length, 2);
});

test('StateStore persists and deduplicates notified IDs', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nuxito-test-'));
  const filePath = path.join(tmpDir, 'state.json');

  const store1 = new StateStore(filePath);
  assert.equal(store1.has('notifiedAnimeEpisodes', 101), false);
  store1.markNotified('notifiedAnimeEpisodes', 101);
  assert.equal(store1.has('notifiedAnimeEpisodes', 101), true);

  const store2 = new StateStore(filePath);
  assert.equal(store2.has('notifiedAnimeEpisodes', 101), true);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('Embed builders produce valid Discord embeds', () => {
  const updateEmbed = buildAnimeUpdateEmbed({
    title: 'Sousou no Frieren',
    episode: 12,
    airingAt: 1797249600,
    score: 91,
    genres: ['Adventure', 'Fantasy'],
    siteUrl: 'https://anilist.co/anime/154587',
    platforms: ['Muse Indonesia', 'Bstation (Bilibili)'],
  });
  assert.ok(updateEmbed.toJSON().title.includes('Sousou no Frieren'));

  const scheduleEmbed = buildAnimeScheduleEmbed('2026-12-14', [], 'Hari Ini');
  assert.ok(scheduleEmbed.toJSON().title.includes('Jadwal Update Anime'));

  const movieEmbed = buildMovieScheduleEmbed({
    todayStr: '2026-12-14',
    nowPlaying: [],
    upcoming: [],
    seriesAiring: [],
  });
  assert.ok(movieEmbed.toJSON().title.includes('Jadwal Film & Series Indonesia'));
});

test('All 4 slash commands are registered in commandMap', () => {
  assert.deepEqual([...commandMap.keys()], [
    'jadwal-anime',
    'update-anime',
    'jadwal-film',
    'update-film',
  ]);
});
