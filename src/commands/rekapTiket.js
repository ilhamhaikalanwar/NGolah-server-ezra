import { EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { StateStore } from '../utils/stateStore.js';
import { isTicketStaff } from '../services/ticketReportService.js';

export const data = new SlashCommandBuilder()
  .setName('rekap-tiket')
  .setDescription('Lihat catatan admin yang bertugas menjawab tiket laporan')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  .setDMPermission(false);

export async function execute(interaction) {
  if (!interaction.guild) {
    await interaction.reply({ content: 'Command ini hanya bisa digunakan di dalam server.', ephemeral: true });
    return;
  }

  if (!isTicketStaff(interaction.member)) {
    await interaction.reply({
      content: 'Hanya **Owner / Head Admin / Admin / Moderator** yang dapat melihat rekap tiket.',
      ephemeral: true,
    });
    return;
  }

  const store = new StateStore();
  const records = store.getTicketRecords(15);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('📋 Catatan Admin Bertugas Tiket')
    .setTimestamp();

  if (!records.length) {
    embed.setDescription('Belum ada catatan admin yang mengambil tiket.');
  } else {
    const lines = records.map((r) => {
      const statusEmoji = r.status === 'resolved' ? '🔒' : '✅';
      const ts = Math.floor(Date.parse(r.updatedAt) / 1000);
      return `${statusEmoji} <#${r.channelId}> (\`#${r.channelName || r.channelId}\`) — <@${r.adminId}> (\`${r.adminTag}\`) • <t:${ts}:R>`;
    });
    embed.setDescription(lines.join('\n'));
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
