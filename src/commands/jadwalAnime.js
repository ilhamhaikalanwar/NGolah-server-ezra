import { SlashCommandBuilder } from 'discord.js';
import { getAnimeSchedule } from '../services/animeService.js';
import { buildAnimeScheduleCards } from '../utils/embeds.js';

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
  const label = DAY_LABELS[dayOffset] || 'Hari Ini';
  const { dateStr, items } = await getAnimeSchedule(dayOffset);
  const embeds = buildAnimeScheduleCards(dateStr, items, label);
  await interaction.editReply({
    content: items.length
      ? `📅 **Jadwal Anime (${label} • ${dateStr})** — menampilkan ${embeds.length} anime:`
      : undefined,
    embeds,
  });
}
