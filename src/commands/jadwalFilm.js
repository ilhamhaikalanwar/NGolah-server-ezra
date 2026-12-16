import { SlashCommandBuilder } from 'discord.js';
import { getMovieAndSeriesSchedule } from '../services/movieService.js';
import { buildMovieScheduleCards } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('jadwal-film')
  .setDescription('Lihat jadwal film bioskop Indonesia & series tayang hari ini');

export async function execute(interaction) {
  await interaction.deferReply();
  const schedule = await getMovieAndSeriesSchedule();
  const embeds = buildMovieScheduleCards(schedule);
  await interaction.editReply({
    content: `🎬 **Jadwal Film & Series Indonesia (${schedule.todayStr})**:`,
    embeds,
  });
}
