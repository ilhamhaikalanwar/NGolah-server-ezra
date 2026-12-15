import fs from 'node:fs';
import path from 'node:path';

const MAX_STORED_IDS = 500;

/**
 * Simple JSON file-backed store to remember notified anime episodes and movie/series updates.
 */
export class StateStore {
  /**
   * @param {string} filePath
   */
  constructor(filePath = path.resolve('data/state.json')) {
    this.filePath = filePath;
    this.state = {
      notifiedAnimeEpisodes: [],
      notifiedMovies: [],
      notifiedSeries: [],
      lastAnimeScheduleDate: '',
      lastMovieScheduleDate: '',
      ticketRecords: [],
    };
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        this.state = {
          notifiedAnimeEpisodes: Array.isArray(parsed.notifiedAnimeEpisodes) ? parsed.notifiedAnimeEpisodes : [],
          notifiedMovies: Array.isArray(parsed.notifiedMovies) ? parsed.notifiedMovies : [],
          notifiedSeries: Array.isArray(parsed.notifiedSeries) ? parsed.notifiedSeries : [],
          lastAnimeScheduleDate: typeof parsed.lastAnimeScheduleDate === 'string' ? parsed.lastAnimeScheduleDate : '',
          lastMovieScheduleDate: typeof parsed.lastMovieScheduleDate === 'string' ? parsed.lastMovieScheduleDate : '',
          ticketRecords: Array.isArray(parsed.ticketRecords) ? parsed.ticketRecords : [],
        };
      }
    } catch {
      // Fall back to empty state if file is unreadable or corrupted
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf-8');
  }

  has(bucket, id) {
    return this.state[bucket]?.includes(String(id)) ?? false;
  }

  markNotified(bucket, id) {
    if (!this.state[bucket]) return;
    const key = String(id);
    if (!this.state[bucket].includes(key)) {
      this.state[bucket].push(key);
      if (this.state[bucket].length > MAX_STORED_IDS) {
        this.state[bucket] = this.state[bucket].slice(-MAX_STORED_IDS);
      }
      this.save();
    }
  }

  getDateMark(key) {
    return this.state[key] || '';
  }

  setDateMark(key, dateStr) {
    this.state[key] = dateStr;
    this.save();
  }

  /**
   * Record or update the admin on duty for a ticket channel.
   * @param {{ channelId: string, channelName?: string, adminId: string, adminTag: string, status: string, timestamp?: string }} record
   */
  recordTicketDuty(record) {
    const existingIdx = this.state.ticketRecords.findIndex((r) => r.channelId === record.channelId);
    const entry = {
      channelId: record.channelId,
      channelName: record.channelName || '',
      adminId: record.adminId,
      adminTag: record.adminTag,
      status: record.status,
      updatedAt: record.timestamp || new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      this.state.ticketRecords[existingIdx] = {
        ...this.state.ticketRecords[existingIdx],
        ...entry,
      };
    } else {
      this.state.ticketRecords.push(entry);
      if (this.state.ticketRecords.length > MAX_STORED_IDS) {
        this.state.ticketRecords = this.state.ticketRecords.slice(-MAX_STORED_IDS);
      }
    }

    this.save();
    return entry;
  }

  getTicketRecords(limit = 15) {
    return this.state.ticketRecords.slice(-limit).reverse();
  }
}
