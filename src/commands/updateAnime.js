import { SlashCommandBuilder } from 'discord.js';
import { getRecentAnimeUpdates } from '../services/animeService.js';
import { buildAnimeUpdateEmbed } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('update-anime')
  .setDescription('Lihat episode anime yang baru saja rilis (6 jam terakhir)');

export async function execute(interaction) {
  await interaction.deferReply();
  const updates = await getRecentAnimeUpdates(360);

  if (!updates.length) {
    await interaction.editReply('Belum ada episode anime populer yang baru rilis dalam 6 jam terakhir.');
    return;
  }

  const embeds = updates.slice(0, 5).map(buildAnimeUpdateEmbed);
  await interaction.editReply({
    content: `Menampilkan **${embeds.length}** update anime terbaru:`,
    embeds,
  });
}
