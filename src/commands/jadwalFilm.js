import { SlashCommandBuilder } from 'discord.js';
import { getMovieAndSeriesSchedule } from '../services/movieService.js';
import { buildMovieScheduleEmbed } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('jadwal-film')
  .setDescription('Lihat jadwal film bioskop Indonesia & series tayang hari ini');

export async function execute(interaction) {
  await interaction.deferReply();
  const schedule = await getMovieAndSeriesSchedule();
  const embed = buildMovieScheduleEmbed(schedule);
  await interaction.editReply({ embeds: [embed] });
}
