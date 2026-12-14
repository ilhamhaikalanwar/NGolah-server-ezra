import { SlashCommandBuilder } from 'discord.js';
import { getLatestMovieAndSeriesUpdates } from '../services/movieService.js';
import { buildMovieUpdateEmbed } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('update-film')
  .setDescription('Lihat film & series terbaru yang rilis / trending di Indonesia');

export async function execute(interaction) {
  await interaction.deferReply();
  const { movies, series } = await getLatestMovieAndSeriesUpdates();
  const combined = [...movies.slice(0, 3), ...series.slice(0, 2)];

  if (!combined.length) {
    await interaction.editReply('Belum ada update film atau series terbaru saat ini.');
    return;
  }

  const embeds = combined.map(buildMovieUpdateEmbed);
  await interaction.editReply({
    content: `Menampilkan **${embeds.length}** update film & series terbaru:`,
    embeds,
  });
}
