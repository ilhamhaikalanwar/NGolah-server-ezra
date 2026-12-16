import { config } from '../config.js';
import { getDateStringInTz } from '../utils/time.js';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE = 'https://image.tmdb.org/t/p/w500';
const TMDB_BACKDROP_BASE = 'https://image.tmdb.org/t/p/w780';

/**
 * Fetch JSON from TMDB API v3.
 * @param {string} endpoint
 * @param {Record<string, string|number>} params
 */
async function fetchTmdb(endpoint, params = {}) {
  if (!config.tmdbApiKey) {
    throw new Error('TMDB_API_KEY belum diisi di file .env');
  }

  const url = new URL(`${TMDB_BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', config.tmdbApiKey);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

function normalizeMovie(item, type = 'movie') {
  const isMovie = type === 'movie';
  const title = isMovie ? item.title || item.original_title : item.name || item.original_name;
  const releaseDate = isMovie ? item.release_date : item.first_air_date;
  return {
    id: item.id,
    type,
    title: title || 'Tanpa Judul',
    overview: item.overview || 'Sinopsis belum tersedia dalam Bahasa Indonesia.',
    releaseDate: releaseDate || 'TBA',
    rating: item.vote_average ? Number(item.vote_average.toFixed(1)) : null,
    posterUrl: item.poster_path ? `${TMDB_IMAGE_BASE}${item.poster_path}` : null,
    backdropUrl: item.backdrop_path ? `${TMDB_BACKDROP_BASE}${item.backdrop_path}` : null,
    tmdbUrl: `https://www.themoviedb.org/${type}/${item.id}`,
    popularity: item.popularity || 0,
  };
}

/**
 * Fetch Now Playing and Upcoming movies in Indonesia, plus Airing Today TV series.
 */
export async function getMovieAndSeriesSchedule() {
  const [nowPlayingId, upcomingId, airingTodayTv] = await Promise.all([
    fetchTmdb('/movie/now_playing', { region: 'ID', language: 'id-ID', page: 1 }),
    fetchTmdb('/movie/upcoming', { region: 'ID', language: 'id-ID', page: 1 }),
    fetchTmdb('/tv/airing_today', { timezone: config.timezone, language: 'id-ID', page: 1 }),
  ]);

  const todayStr = getDateStringInTz(0, config.timezone);

  const nowPlaying = (nowPlayingId.results || [])
    .slice(0, 6)
    .map((item) => normalizeMovie(item, 'movie'));

  const upcoming = (upcomingId.results || [])
    .filter((item) => !item.release_date || item.release_date >= todayStr)
    .slice(0, 6)
    .map((item) => normalizeMovie(item, 'movie'));

  const seriesAiring = (airingTodayTv.results || [])
    .slice(0, 6)
    .map((item) => normalizeMovie(item, 'tv'));

  return {
    todayStr,
    nowPlaying,
    upcoming,
    seriesAiring,
  };
}

/**
 * Fetch latest Indonesia movie releases & trending/new series updates for notifications.
 */
export async function getLatestMovieAndSeriesUpdates() {
  const todayStr = getDateStringInTz(0, config.timezone);
  const weekAgoStr = getDateStringInTz(-7, config.timezone);

  const [recentIdMovies, trendingTv] = await Promise.all([
    fetchTmdb('/discover/movie', {
      region: 'ID',
      language: 'id-ID',
      sort_by: 'popularity.desc',
      'primary_release_date.gte': weekAgoStr,
      'primary_release_date.lte': todayStr,
      page: 1,
    }),
    fetchTmdb('/trending/tv/day', {
      language: 'id-ID',
      page: 1,
    }),
  ]);

  const movies = (recentIdMovies.results || [])
    .slice(0, 5)
    .map((item) => normalizeMovie(item, 'movie'));

  const series = (trendingTv.results || [])
    .slice(0, 5)
    .map((item) => normalizeMovie(item, 'tv'));

  return { movies, series };
}
