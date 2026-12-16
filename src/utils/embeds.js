import { EmbedBuilder } from 'discord.js';
import { formatIndonesianDate, formatWibTime } from './time.js';

const COLOR_ANIME = 0xff6b9d; // Sakura pink
const COLOR_MOVIE = 0x5865f2; // Discord blurple
const COLOR_UPDATE = 0x57f287; // Fresh green

function truncate(text, max = 180) {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
}

/**
 * Build a rich embed for a newly aired anime episode.
 * @param {any} item
 */
export function buildAnimeUpdateEmbed(item) {
  const platformText =
    item.platforms?.length > 0 ? item.platforms.join(', ') : 'Cek Bstation / Muse Indonesia / Crunchyroll';

  const embed = new EmbedBuilder()
    .setColor(COLOR_UPDATE)
    .setTitle(`🌸 Update Anime Baru: ${item.title}`)
    .setURL(item.siteUrl)
    .setDescription(`**Episode ${item.episode}** baru saja rilis!`)
    .addFields(
      { name: '⏰ Jam Tayang (WIB)', value: `${formatWibTime(item.airingAt)} WIB`, inline: true },
      { name: '⭐ Skor', value: item.score ? `${item.score}%` : 'Belum ada', inline: true },
      { name: '📺 Platform Resmi (ID)', value: platformText, inline: false },
    )
    .setFooter({ text: 'Sumber: AniList • Jadwal Otomatis WIB' })
    .setTimestamp(new Date(item.airingAt * 1000));

  if (item.genres?.length) {
    embed.addFields({ name: '🏷️ Genre', value: item.genres.join(', '), inline: false });
  }
  if (item.coverImage) {
    embed.setThumbnail(item.coverImage);
  }
  const banner = item.bannerImage || item.coverImage;
  if (banner) {
    embed.setImage(banner);
  }
  return embed;
}

/**
 * Build a daily anime schedule embed in WIB.
 * @param {string} dateStr
 * @param {any[]} items
 * @param {string} label
 */
export function buildAnimeScheduleEmbed(dateStr, items, label = 'Hari Ini') {
  const formattedDate = formatIndonesianDate(`${dateStr}T12:00:00+07:00`);
  const embed = new EmbedBuilder()
    .setColor(COLOR_ANIME)
    .setTitle(`📅 Jadwal Update Anime (${label})`)
    .setDescription(`**${formattedDate}** • Semua jam dalam **WIB (Asia/Jakarta)**`)
    .setFooter({ text: 'Gunakan /jadwal-anime untuk cek jadwal kapan saja' })
    .setTimestamp();

  if (!items.length) {
    embed.addFields({
      name: 'Belum ada jadwal',
      value: 'Tidak ada anime populer yang terjadwal tayang pada hari ini.',
    });
    return embed;
  }

  const lines = items.slice(0, 18).map((item) => {
    const time = formatWibTime(item.airingAt);
    const platform = item.platforms?.length ? ` • _${item.platforms.slice(0, 2).join(', ')}_` : '';
    return `\`${time} WIB\` • **[${item.title}](${item.siteUrl})** (Ep ${item.episode})${platform}`;
  });

  // Split into chunks under 1024 chars per Discord field limit
  let current = '';
  let part = 1;
  for (const line of lines) {
    if ((current + '\n' + line).length > 1000) {
      embed.addFields({ name: part === 1 ? 'Daftar Tayang' : 'Lanjutan', value: current });
      current = line;
      part += 1;
    } else {
      current = current ? `${current}\n${line}` : line;
    }
  }
  if (current) {
    embed.addFields({ name: part === 1 ? 'Daftar Tayang' : 'Lanjutan', value: current });
  }

  if (items.length > 18) {
    embed.addFields({
      name: 'Lainnya',
      value: `+${items.length - 18} anime lainnya tayang hari ini.`,
    });
  }

  const featuredBanner = items.map((i) => i.bannerImage || i.coverImage).find(Boolean);
  if (featuredBanner) {
    embed.setImage(featuredBanner);
  }

  return embed;
}

/**
 * Build individual card embeds (name, link, explanation, image) for anime schedule items.
 * @param {string} dateStr
 * @param {any[]} items
 * @param {string} label
 */
export function buildAnimeScheduleCards(dateStr, items, label = 'Hari Ini') {
  if (!items.length) {
    return [buildAnimeScheduleEmbed(dateStr, items, label)];
  }

  return items.slice(0, 6).map((item) => {
    const platformText =
      item.platforms?.length > 0 ? item.platforms.join(', ') : 'Cek Bstation / Muse Indonesia / Crunchyroll';
    const embed = new EmbedBuilder()
      .setColor(COLOR_ANIME)
      .setTitle(`📅 ${item.title} (Ep ${item.episode})`)
      .setURL(item.siteUrl)
      .setDescription(`Jadwal tayang **${label}** pukul **${formatWibTime(item.airingAt)} WIB**`)
      .addFields(
        { name: '⭐ Skor', value: item.score ? `${item.score}%` : 'Belum ada', inline: true },
        { name: '📺 Platform Resmi (ID)', value: platformText, inline: true },
      )
      .setFooter({ text: `Sumber: AniList • ${label}` })
      .setTimestamp(new Date(item.airingAt * 1000));

    if (item.genres?.length) {
      embed.addFields({ name: '🏷️ Genre', value: item.genres.join(', '), inline: false });
    }
    if (item.coverImage) {
      embed.setThumbnail(item.coverImage);
    }
    const banner = item.bannerImage || item.coverImage;
    if (banner) {
      embed.setImage(banner);
    }
    return embed;
  });
}

/**
 * Build an embed for a new movie or series update in Indonesia.
 * @param {any} item
 */
export function buildMovieUpdateEmbed(item) {
  const isMovie = item.type === 'movie';
  const badge = isMovie ? '🎬 Update Film Baru (ID)' : '📺 Update Series Baru';

  const embed = new EmbedBuilder()
    .setColor(COLOR_UPDATE)
    .setTitle(`${badge}: ${item.title}`)
    .setURL(item.tmdbUrl)
    .setDescription(truncate(item.overview, 240))
    .addFields(
      { name: '📅 Tanggal Rilis', value: item.releaseDate || 'TBA', inline: true },
      { name: '⭐ Rating TMDB', value: item.rating ? `${item.rating}/10` : 'Belum ada', inline: true },
    )
    .setFooter({ text: 'Sumber: TMDB Region Indonesia (ID)' })
    .setTimestamp();

  if (item.posterUrl) {
    embed.setThumbnail(item.posterUrl);
  }
  const banner = item.backdropUrl || item.posterUrl;
  if (banner) {
    embed.setImage(banner);
  }
  return embed;
}

/**
 * Build an embed showing Now Playing, Upcoming Movies in Indonesia, and Airing Today Series.
 * @param {{ todayStr: string, nowPlaying: any[], upcoming: any[], seriesAiring: any[] }} data
 */
export function buildMovieScheduleEmbed({ todayStr, nowPlaying, upcoming, seriesAiring }) {
  const formattedDate = formatIndonesianDate(`${todayStr}T12:00:00+07:00`);
  const embed = new EmbedBuilder()
    .setColor(COLOR_MOVIE)
    .setTitle('🎬 Jadwal Film & Series Indonesia')
    .setDescription(`Update per **${formattedDate}** (Region: Indonesia)`)
    .setFooter({ text: 'Sumber: TMDB • Gunakan /jadwal-film untuk cek kapan saja' })
    .setTimestamp();

  const formatList = (list) =>
    list.length
      ? list
          .map(
            (m) =>
              `• **[${m.title}](${m.tmdbUrl})** (${m.releaseDate})${m.rating ? ` ⭐ ${m.rating}` : ''}`,
          )
          .join('\n')
      : '_Tidak ada data._';

  embed.addFields(
    { name: '🍿 Sedang Tayang di Bioskop (ID)', value: formatList(nowPlaying), inline: false },
    { name: '🗓️ Segera Tayang (Upcoming ID)', value: formatList(upcoming), inline: false },
    { name: '📺 Series Tayang Hari Ini', value: formatList(seriesAiring), inline: false },
  );

  const featuredBanner = [...nowPlaying, ...upcoming, ...seriesAiring]
    .map((m) => m.backdropUrl || m.posterUrl)
    .find(Boolean);
  if (featuredBanner) {
    embed.setImage(featuredBanner);
  }

  return embed;
}

/**
 * Build individual card embeds (name, link, explanation, image) for movie/series schedule items.
 * @param {{ todayStr: string, nowPlaying: any[], upcoming: any[], seriesAiring: any[] }} data
 */
export function buildMovieScheduleCards({ todayStr, nowPlaying, upcoming, seriesAiring }) {
  const tagged = [
    ...nowPlaying.slice(0, 2).map((item) => ({ item, category: '🍿 Sedang Tayang di Bioskop (ID)' })),
    ...upcoming.slice(0, 2).map((item) => ({ item, category: '🗓️ Segera Tayang (Upcoming ID)' })),
    ...seriesAiring.slice(0, 2).map((item) => ({ item, category: '📺 Series Tayang Hari Ini' })),
  ];

  if (!tagged.length) {
    return [buildMovieScheduleEmbed({ todayStr, nowPlaying, upcoming, seriesAiring })];
  }

  return tagged.map(({ item, category }) => {
    const embed = new EmbedBuilder()
      .setColor(COLOR_MOVIE)
      .setTitle(`🎬 ${item.title}`)
      .setURL(item.tmdbUrl)
      .setDescription(truncate(item.overview, 220))
      .addFields(
        { name: '📌 Kategori', value: category, inline: true },
        { name: '📅 Tanggal Rilis', value: item.releaseDate || 'TBA', inline: true },
        { name: '⭐ Rating TMDB', value: item.rating ? `${item.rating}/10` : 'Belum ada', inline: true },
      )
      .setFooter({ text: 'Sumber: TMDB Region Indonesia (ID)' })
      .setTimestamp();

    if (item.posterUrl) {
      embed.setThumbnail(item.posterUrl);
    }
    const banner = item.backdropUrl || item.posterUrl;
    if (banner) {
      embed.setImage(banner);
    }
    return embed;
  });
}

const COLOR_ART_REJECTED = 0xed4245; // Discord red
const COLOR_ART_REVOKED = 0x95a5a6; // Neutral gray

/**
 * Build an embed summarizing the setup of the 4 art tier roles.
 * @param {{ created: any[], existing: any[] }} data
 */
export function buildArtRoleSetupEmbed({ created, existing }) {
  const formatRoles = (roles) =>
    roles.length ? roles.map((role) => `• <@&${role.id}> (\`${role.name}\`)`).join('\n') : '_Tidak ada_';

  return new EmbedBuilder()
    .setColor(COLOR_UPDATE)
    .setTitle('🎨 Setup Role Penilaian Seni')
    .setDescription('Role tingkatan seni siap digunakan oleh admin melalui `/nilai-seni`.')
    .addFields(
      { name: '🆕 Baru Dibuat', value: formatRoles(created), inline: false },
      { name: '✅ Sudah Tersedia', value: formatRoles(existing), inline: false },
    )
    .setFooter({ text: 'Pastikan posisi role bot berada di atas role seni tersebut' })
    .setTimestamp();
}

/**
 * Build an embed for an admin's artwork evaluation result.
 * @param {{
 *   targetUser: { id: string, tag?: string, displayAvatarURL?: () => string },
 *   adminUser: { id: string },
 *   status: 'approved' | 'rejected' | 'revoked',
 *   tierInfo?: { name: string, color: number } | null,
 *   assignedRole?: { id: string, name: string } | null,
 *   removedRoles?: Array<{ id: string, name: string }>,
 *   note?: string | null,
 *   artworkUrl?: string | null,
 * }} data
 */
export function buildArtEvaluationEmbed({
  targetUser,
  adminUser,
  status,
  tierInfo = null,
  assignedRole = null,
  removedRoles = [],
  note = null,
  artworkUrl = null,
}) {
  let color = COLOR_ART_REJECTED;
  let title = '🎨 Hasil Penilaian Karya Seni';
  let statusText = '❌ **Belum Pantas** — Karya belum memenuhi syarat untuk mendapatkan role seni ini.';

  if (status === 'approved' && assignedRole) {
    color = tierInfo?.color ?? COLOR_UPDATE;
    title = `🎨 Penilaian Seni Disetujui: ${assignedRole.name}`;
    statusText = `✅ **Pantas!** Mendapatkan role <@&${assignedRole.id}>`;
  } else if (status === 'revoked') {
    color = COLOR_ART_REVOKED;
    title = '🎨 Role Seni Dicabut';
    statusText =
      removedRoles.length > 0
        ? `🗑️ Role seni sebelumnya telah dicabut: ${removedRoles.map((r) => `<@&${r.id}>`).join(', ')}`
        : 'ℹ️ Member tidak memiliki role seni aktif untuk dicabut.';
  }

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(statusText)
    .addFields(
      { name: '👤 Kreator', value: `<@${targetUser.id}>`, inline: true },
      { name: '🛡️ Dinilai Oleh', value: `<@${adminUser.id}>`, inline: true },
    )
    .setTimestamp();

  if (status === 'approved' && removedRoles.length > 0) {
    embed.addFields({
      name: '🔄 Role Sebelumnya Diganti',
      value: removedRoles.map((r) => `<@&${r.id}>`).join(', '),
      inline: false,
    });
  }

  if (note) {
    embed.addFields({ name: '📝 Catatan Admin', value: truncate(note, 1000), inline: false });
  }

  if (typeof targetUser.displayAvatarURL === 'function') {
    embed.setThumbnail(targetUser.displayAvatarURL());
  }

  if (artworkUrl) {
    embed.setImage(artworkUrl);
  }

  return embed;
}
