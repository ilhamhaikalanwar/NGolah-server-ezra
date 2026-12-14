import { SlashCommandBuilder } from 'discord.js';
import { getAnimeSchedule } from '../services/animeService.js';
import { buildAnimeScheduleEmbed } from '../utils/embeds.js';

const DAY_LABELS = {
  0: 'Hari Ini',
  1: 'Besok',
  2: 'Lusa',
};

export const data = new SlashCommandBuilder()
  .setName('jadwal-anime')
  .setDescription('Lihat jadwal update anime terbaru dalam WIB (Asia/Jakarta)')
  .addIntegerOption((option) =>
    option
      .setName('hari')
      .setDescription('Pilih hari jadwal')
      .setRequired(false)
      .addChoices(
        { name: 'Hari Ini', value: 0 },
        { name: 'Besok', value: 1 },
        { name: 'Lusa', value: 2 },
      ),
  );

export async function execute(interaction) {
  await interaction.deferReply();
  const dayOffset = interaction.options.getInteger('hari') ?? 0;
  const { dateStr, items } = await getAnimeSchedule(dayOffset);
  const embed = buildAnimeScheduleEmbed(dateStr, items, DAY_LABELS[dayOffset] || 'Hari Ini');
  await interaction.editReply({ embeds: [embed] });
}
