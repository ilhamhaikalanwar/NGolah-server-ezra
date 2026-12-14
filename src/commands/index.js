import * as jadwalAnime from './jadwalAnime.js';
import * as updateAnime from './updateAnime.js';
import * as jadwalFilm from './jadwalFilm.js';
import * as updateFilm from './updateFilm.js';

export const commands = [jadwalAnime, updateAnime, jadwalFilm, updateFilm];

export const commandMap = new Map(commands.map((cmd) => [cmd.data.name, cmd]));
