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

  return embed;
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

  return embed;
}
