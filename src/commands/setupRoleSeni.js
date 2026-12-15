import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { ensureArtRoles } from '../services/artRoleService.js';
import { buildArtRoleSetupEmbed } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('setup-role-seni')
  .setDescription('Buat 4 role penilaian seni (Pemula, Lanjutan, Hard, Profesional Seni) di server')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .setDMPermission(false);

export async function execute(interaction) {
  if (!interaction.guild) {
    await interaction.reply({ content: 'Command ini hanya bisa digunakan di dalam server.', ephemeral: true });
    return;
  }

  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);

  if (!isAdmin) {
    await interaction.reply({
      content: 'Hanya **Admin** (`Administrator`) yang bisa menjalankan command ini.',
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const result = await ensureArtRoles(interaction.guild);
  const embed = buildArtRoleSetupEmbed(result);
  await interaction.editReply({ embeds: [embed] });
}
