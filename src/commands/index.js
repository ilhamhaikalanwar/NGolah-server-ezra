import * as jadwalAnime from './jadwalAnime.js';
import * as updateAnime from './updateAnime.js';
import * as jadwalFilm from './jadwalFilm.js';
import * as updateFilm from './updateFilm.js';
import * as setupRoleSeni from './setupRoleSeni.js';
import * as nilaiSeni from './nilaiSeni.js';
import * as rekapTiket from './rekapTiket.js';

export const commands = [jadwalAnime, updateAnime, jadwalFilm, updateFilm, setupRoleSeni, nilaiSeni, rekapTiket];

export const commandMap = new Map(commands.map((cmd) => [cmd.data.name, cmd]));
