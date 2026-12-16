import { getWibDayRange } from '../utils/time.js';

const ANILIST_ENDPOINT = 'https://graphql.anilist.co';

const STREAMING_KEYWORDS = [
  { match: 'bilibili', label: 'Bstation (Bilibili)' },
  { match: 'bstation', label: 'Bstation' },
  { match: 'muse', label: 'Muse Indonesia' },
  { match: 'ani-one', label: 'Ani-One' },
  { match: 'netflix', label: 'Netflix' },
  { match: 'crunchyroll', label: 'Crunchyroll' },
  { match: 'iqiyi', label: 'iQIYI' },
  { match: 'iq.com', label: 'iQIYI' },
  { match: 'disney', label: 'Disney+' },
  { match: 'primevideo', label: 'Prime Video' },
  { match: 'amazon', label: 'Prime Video' },
  { match: 'youtube', label: 'YouTube' },
];

const AIRING_SCHEDULE_QUERY = `
query ($start: Int, $end: Int, $page: Int) {
  Page(page: $page, perPage: 50) {
    pageInfo {
      hasNextPage
    }
    airingSchedules(airingAt_greater: $start, airingAt_lesser: $end, sort: TIME) {
      id
      airingAt
      episode
      media {
        id
        isAdult
        popularity
        averageScore
        siteUrl
        title {
          romaji
          english
        }
        coverImage {
          large
        }
        bannerImage
        genres
        externalLinks {
          site
          url
          type
        }
      }
    }
  }
}
`;

/**
 * Execute a GraphQL query against AniList.
 * @param {string} query
 * @param {Record<string, unknown>} variables
 * @returns {Promise<any>}
 */
async function queryAniList(query, variables) {
  const response = await fetch(ANILIST_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    throw new Error(`AniList API error: ${response.status} ${response.statusText}`);
  }

  const json = await response.json();
  if (json.errors?.length) {
    throw new Error(`AniList GraphQL error: ${json.errors[0].message}`);
  }
  return json.data;
}

/**
 * Extract Indonesian-accessible streaming platform names from AniList externalLinks.
 * @param {Array<{ site?: string, url?: string, type?: string }>} links
 * @returns {string[]}
 */
export function extractStreamingPlatforms(links = []) {
  const found = new Set();
  for (const link of links) {
    if (link.type && link.type !== 'STREAMING') continue;
    const combined = `${link.site || ''} ${link.url || ''}`.toLowerCase();
    for (const item of STREAMING_KEYWORDS) {
      if (combined.includes(item.match)) {
        found.add(item.label);
        break;
      }
    }
  }
  return [...found];
}

/**
 * Normalize an AniList airingSchedule item into a clean object.
 * @param {any} item
 */
function normalizeScheduleItem(item) {
  const title = item.media?.title?.english || item.media?.title?.romaji || 'Unknown Title';
  return {
    scheduleId: item.id,
    mediaId: item.media.id,
    title,
    romajiTitle: item.media?.title?.romaji || title,
    episode: item.episode,
    airingAt: item.airingAt,
    popularity: item.media?.popularity || 0,
    score: item.media?.averageScore || null,
    genres: (item.media?.genres || []).slice(0, 3),
    coverImage: item.media?.coverImage?.large || null,
    bannerImage: item.media?.bannerImage || null,
    siteUrl: item.media?.siteUrl || 'https://anilist.co',
    platforms: extractStreamingPlatforms(item.media?.externalLinks),
  };
}

/**
 * Fetch airing schedules between two Unix timestamps (seconds), filtering out adult titles.
 * @param {number} start
 * @param {number} end
 * @param {{ minPopularity?: number }} options
 */
async function fetchSchedulesInRange(start, end, { minPopularity = 1000 } = {}) {
  const results = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && page <= 4) {
    const data = await queryAniList(AIRING_SCHEDULE_QUERY, { start, end, page });
    const pageData = data?.Page;
    const schedules = pageData?.airingSchedules || [];

    for (const item of schedules) {
      if (!item.media || item.media.isAdult) continue;
      if ((item.media.popularity || 0) < minPopularity) continue;
      results.push(normalizeScheduleItem(item));
    }

    hasNextPage = Boolean(pageData?.pageInfo?.hasNextPage);
    page += 1;
  }

  return results;
}

/**
 * Get the anime airing schedule for a WIB day offset (0 = today, 1 = tomorrow, etc.).
 * @param {number} dayOffset
 */
export async function getAnimeSchedule(dayOffset = 0) {
  const { start, end, dateStr } = getWibDayRange(dayOffset);
  const items = await fetchSchedulesInRange(start, end, { minPopularity: 1500 });
  return { dateStr, items };
}

/**
 * Get anime episodes that aired within the last `lookbackMinutes`.
 * @param {number} lookbackMinutes
 */
export async function getRecentAnimeUpdates(lookbackMinutes = 45) {
  const now = Math.floor(Date.now() / 1000);
  const start = now - lookbackMinutes * 60;
  return fetchSchedulesInRange(start, now, { minPopularity: 3000 });
}
