import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { extractStreamingPlatforms } from '../src/services/animeService.js';
import { formatWibTime, getWibDayRange } from '../src/utils/time.js';
import { StateStore } from '../src/utils/stateStore.js';
import {
  buildAnimeScheduleCards,
  buildAnimeScheduleEmbed,
  buildAnimeUpdateEmbed,
  buildArtEvaluationEmbed,
  buildArtRoleSetupEmbed,
  buildMovieScheduleCards,
  buildMovieScheduleEmbed,
  buildMovieUpdateEmbed,
} from '../src/utils/embeds.js';
import { ART_ROLE_TIERS, ensureArtRoles, evaluateMemberArtRole } from '../src/services/artRoleService.js';
import {
  buildTicketFormatEmbed,
  buildTicketReportPayload,
  detectTicketCreatorId,
  isTicketChannel,
} from '../src/services/ticketReportService.js';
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
    coverImage: 'https://example.com/cover.jpg',
    bannerImage: 'https://example.com/banner.jpg',
    platforms: ['Muse Indonesia', 'Bstation (Bilibili)'],
  });
  assert.ok(updateEmbed.toJSON().title.includes('Sousou no Frieren'));
  assert.equal(updateEmbed.toJSON().image.url, 'https://example.com/banner.jpg');

  const movieUpdateEmbed = buildMovieUpdateEmbed({
    id: 1,
    type: 'tv',
    title: 'Harry Potter',
    overview: 'Petualangan sihir',
    releaseDate: '2026-12-25',
    rating: 8.5,
    posterUrl: 'https://example.com/poster.jpg',
    backdropUrl: 'https://example.com/backdrop.jpg',
    tmdbUrl: 'https://www.themoviedb.org/tv/1',
  });
  assert.equal(movieUpdateEmbed.toJSON().thumbnail.url, 'https://example.com/poster.jpg');
  assert.equal(movieUpdateEmbed.toJSON().image.url, 'https://example.com/backdrop.jpg');

  const scheduleEmbed = buildAnimeScheduleEmbed(
    '2026-12-14',
    [
      {
        title: 'Frieren',
        episode: 12,
        airingAt: 1797249600,
        siteUrl: 'https://anilist.co',
        bannerImage: 'https://example.com/anime-schedule-banner.jpg',
        platforms: [],
      },
    ],
    'Hari Ini',
  );
  assert.ok(scheduleEmbed.toJSON().title.includes('Jadwal Update Anime'));
  assert.equal(scheduleEmbed.toJSON().image.url, 'https://example.com/anime-schedule-banner.jpg');

  const movieEmbed = buildMovieScheduleEmbed({
    todayStr: '2026-12-14',
    nowPlaying: [
      {
        title: 'Film Contoh',
        releaseDate: '2026-12-14',
        tmdbUrl: 'https://www.themoviedb.org/movie/1',
        backdropUrl: 'https://example.com/movie-schedule-banner.jpg',
      },
    ],
    upcoming: [],
    seriesAiring: [],
  });
  assert.ok(movieEmbed.toJSON().title.includes('Jadwal Film & Series Indonesia'));
  assert.equal(movieEmbed.toJSON().image.url, 'https://example.com/movie-schedule-banner.jpg');

  const animeCards = buildAnimeScheduleCards(
    '2026-12-14',
    [
      {
        title: 'Frieren',
        episode: 12,
        airingAt: 1797249600,
        siteUrl: 'https://anilist.co',
        coverImage: 'https://example.com/cover.jpg',
        bannerImage: 'https://example.com/banner.jpg',
        platforms: ['Muse Indonesia'],
      },
    ],
    'Hari Ini',
  );
  assert.equal(animeCards.length, 1);
  assert.equal(animeCards[0].toJSON().image.url, 'https://example.com/banner.jpg');

  const movieCards = buildMovieScheduleCards({
    todayStr: '2026-12-14',
    nowPlaying: [
      {
        title: 'Film A',
        overview: 'Sinopsis Film A',
        releaseDate: '2026-12-14',
        rating: 8.1,
        posterUrl: 'https://example.com/poster.jpg',
        backdropUrl: 'https://example.com/backdrop.jpg',
        tmdbUrl: 'https://www.themoviedb.org/movie/1',
      },
    ],
    upcoming: [],
    seriesAiring: [],
  });
  assert.equal(movieCards.length, 1);
  assert.equal(movieCards[0].toJSON().image.url, 'https://example.com/backdrop.jpg');
});

test('All 7 slash commands are registered in commandMap', () => {
  assert.deepEqual([...commandMap.keys()], [
    'jadwal-anime',
    'update-anime',
    'jadwal-film',
    'update-film',
    'setup-role-seni',
    'nilai-seni',
    'rekap-tiket',
  ]);
});

function createMockGuild({ canManageRoles = true, botPosition = 10, initialRoles = [] } = {}) {
  let nextId = 100;
  const roleMap = new Map(initialRoles.map((r) => [r.id, r]));

  const cache = {
    find(fn) {
      for (const role of roleMap.values()) {
        if (fn(role)) return role;
      }
      return undefined;
    },
    has(id) {
      return roleMap.has(id);
    },
  };

  return {
    roles: {
      cache,
      async fetch() {
        return cache;
      },
      async create({ name, color }) {
        const id = String(++nextId);
        const role = { id, name, color, position: 1 };
        roleMap.set(id, role);
        return role;
      },
    },
    members: {
      me: {
        permissions: {
          has: () => canManageRoles,
        },
        roles: {
          highest: {
            comparePositionTo: (role) => botPosition - (role.position ?? 1),
          },
        },
      },
    },
  };
}

function createMockMember(initialRoleIds = []) {
  const memberRoles = new Set(initialRoleIds);
  return {
    roles: {
      cache: {
        has: (id) => memberRoles.has(id),
      },
      async add(role) {
        memberRoles.add(role.id);
      },
      async remove(roles) {
        for (const r of roles) {
          memberRoles.delete(r.id);
        }
      },
    },
    getRoleIds: () => [...memberRoles],
  };
}

test('ART_ROLE_TIERS defines the 4 art roles in order', () => {
  assert.deepEqual(
    ART_ROLE_TIERS.map((t) => t.name),
    ['Pemula Seni', 'Lanjutan Seni', 'Hard Seni', 'Profesional Seni'],
  );
});

test('ensureArtRoles creates missing roles and reuses existing ones case-insensitively', async () => {
  const existingBeginner = { id: '1', name: 'pemula Seni', position: 1 };
  const guild = createMockGuild({ initialRoles: [existingBeginner] });

  const { created, existing, rolesByKey } = await ensureArtRoles(guild);
  assert.equal(existing.length, 1);
  assert.equal(existing[0].id, '1');
  assert.equal(created.length, 3);
  assert.equal(rolesByKey.get('pemula').id, '1');
  assert.equal(rolesByKey.get('profesional').name, 'Profesional Seni');
});

test('evaluateMemberArtRole assigns tier, replaces previous tier, and handles reject/revoke', async () => {
  const guild = createMockGuild();
  const { rolesByKey } = await ensureArtRoles(guild);
  const member = createMockMember();

  // Approve Pemula Seni
  const res1 = await evaluateMemberArtRole({
    guild,
    targetMember: member,
    decision: 'pemula',
    adminTag: 'Admin#0001',
  });
  assert.equal(res1.status, 'approved');
  assert.deepEqual(member.getRoleIds(), [rolesByKey.get('pemula').id]);

  // Reject for next tier -> keeps existing Pemula Seni
  const resReject = await evaluateMemberArtRole({
    guild,
    targetMember: member,
    decision: 'tolak',
    adminTag: 'Admin#0001',
  });
  assert.equal(resReject.status, 'rejected');
  assert.deepEqual(member.getRoleIds(), [rolesByKey.get('pemula').id]);

  // Upgrade to Hard Seni -> removes Pemula Seni and assigns Hard Seni
  const resUpgrade = await evaluateMemberArtRole({
    guild,
    targetMember: member,
    decision: 'hard',
    adminTag: 'Admin#0001',
  });
  assert.equal(resUpgrade.status, 'approved');
  assert.equal(resUpgrade.removedRoles.length, 1);
  assert.deepEqual(member.getRoleIds(), [rolesByKey.get('hard').id]);

  // Revoke art role
  const resRevoke = await evaluateMemberArtRole({
    guild,
    targetMember: member,
    decision: 'cabut',
    adminTag: 'Admin#0001',
  });
  assert.equal(resRevoke.status, 'revoked');
  assert.deepEqual(member.getRoleIds(), []);
});

test('evaluateMemberArtRole throws when bot lacks ManageRoles permission', async () => {
  const guild = createMockGuild({ canManageRoles: false });
  const member = createMockMember();

  await assert.rejects(
    () => evaluateMemberArtRole({ guild, targetMember: member, decision: 'pemula' }),
    /Manage Roles/,
  );
});

test('Art role embeds produce valid Discord embeds', () => {
  const setupEmbed = buildArtRoleSetupEmbed({
    created: [{ id: '1', name: 'Pemula Seni' }],
    existing: [],
  });
  assert.ok(setupEmbed.toJSON().title.includes('Setup Role Penilaian Seni'));

  const evalEmbed = buildArtEvaluationEmbed({
    targetUser: { id: '123' },
    adminUser: { id: '456' },
    status: 'approved',
    tierInfo: { name: 'Profesional Seni', color: 0xf1c40f },
    assignedRole: { id: '99', name: 'Profesional Seni' },
    note: 'Komposisi dan rendering sangat bagus!',
  });
  assert.ok(evalEmbed.toJSON().title.includes('Profesional Seni'));
});

test('isTicketChannel detects ticket channels and ignores reports channel', () => {
  assert.equal(isTicketChannel({ type: 0, name: 'ticket-0001' }), true);
  assert.equal(isTicketChannel({ type: 0, name: 'laporan-member' }), true);
  assert.equal(isTicketChannel({ type: 0, name: '🚨・reports' }), false);
  assert.equal(isTicketChannel({ type: 0, name: 'general' }), false);
});

test('buildTicketReportPayload builds Head Admin notification and claim buttons', () => {
  const pending = buildTicketReportPayload({
    guildId: '100',
    channelId: '200',
    channelName: 'ticket-0001',
    creatorId: '999888777666555444',
    creatorAvatarUrl: 'https://cdn.discordapp.com/avatars/999/avatar.png',
    creatorTag: 'Creator#0001',
    headAdminRole: { id: '300' },
    status: 'pending',
  });
  assert.ok(pending.content.includes('<@&300>'));
  assert.equal(pending.components[0].toJSON().components.length, 2);
  assert.equal(pending.components[0].toJSON().components[0].custom_id, 'ticket_claim:200');
  assert.ok(pending.embeds[0].toJSON().fields.some((f) => f.value.includes('999888777666555444')));
  assert.equal(pending.embeds[0].toJSON().image.url, 'https://cdn.discordapp.com/avatars/999/avatar.png');
  assert.equal(pending.embeds[0].toJSON().author.name, 'Creator#0001');

  const claimed = buildTicketReportPayload({
    guildId: '100',
    channelId: '200',
    channelName: 'ticket-0001',
    creatorId: '999888777666555444',
    headAdminRole: { id: '300' },
    status: 'claimed',
    adminUser: { id: '400', tag: 'HeadAdmin#0001' },
    updatedAtUnix: 1797349363,
  });
  assert.equal(claimed.components[0].toJSON().components[0].custom_id, 'ticket_resolve:200');
  assert.ok(claimed.embeds[0].toJSON().fields.some((f) => f.value.includes('<@400>')));
});

test('detectTicketCreatorId and buildTicketFormatEmbed work as expected', () => {
  const channelFromOverwrite = {
    client: { user: { id: '111' } },
    guild: { members: { cache: new Map() } },
    permissionOverwrites: {
      cache: new Map([
        ['111', { id: '111', type: 1 }],
        ['555666777888999000', { id: '555666777888999000', type: 1 }],
      ]),
    },
  };
  assert.equal(detectTicketCreatorId(channelFromOverwrite), '555666777888999000');

  const formatEmbed = buildTicketFormatEmbed('555666777888999000').toJSON();
  assert.ok(formatEmbed.description.includes('555666777888999000'));
  assert.equal(formatEmbed.fields.length, 2);
  assert.ok(formatEmbed.fields[0].name.includes('Report Orang Rusuh'));
  assert.ok(formatEmbed.fields[1].name.includes('Pengambilan Role'));
});

test('StateStore records and updates ticket duty admin', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'nuxito-ticket-test-'));
  const filePath = path.join(tmpDir, 'state.json');

  const store = new StateStore(filePath);
  store.recordTicketDuty({
    channelId: '200',
    channelName: 'ticket-0001',
    adminId: '400',
    adminTag: 'HeadAdmin#0001',
    status: 'claimed',
  });
  store.recordTicketDuty({
    channelId: '200',
    channelName: 'ticket-0001',
    adminId: '400',
    adminTag: 'HeadAdmin#0001',
    status: 'resolved',
  });

  const storeReloaded = new StateStore(filePath);
  const records = storeReloaded.getTicketRecords(10);
  assert.equal(records.length, 1);
  assert.equal(records[0].status, 'resolved');
  assert.equal(records[0].adminTag, 'HeadAdmin#0001');

  fs.rmSync(tmpDir, { recursive: true, force: true });
});
