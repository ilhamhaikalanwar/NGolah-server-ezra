import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import { evaluateMemberArtRole } from '../services/artRoleService.js';
import { buildArtEvaluationEmbed } from '../utils/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('nilai-seni')
  .setDescription('Nilai karya seni member dan tentukan apakah pantas mendapat role seni')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
  .setDMPermission(false)
  .addUserOption((option) =>
    option.setName('member').setDescription('Member yang karyanya dinilai').setRequired(true),
  )
  .addStringOption((option) =>
    option
      .setName('keputusan')
      .setDescription('Hasil penilaian admin untuk karya member')
      .setRequired(true)
      .addChoices(
        { name: '1. Pemula Seni', value: 'pemula' },
        { name: '2. Lanjutan Seni', value: 'lanjutan' },
        { name: '3. Hard Seni', value: 'hard' },
        { name: '4. Profesional Seni', value: 'profesional' },
        { name: 'Belum Pantas / Ditolak', value: 'tolak' },
        { name: 'Cabut Role Seni', value: 'cabut' },
      ),
  )
  .addStringOption((option) =>
    option
      .setName('catatan')
      .setDescription('Catatan atau feedback penilaian dari admin (opsional)')
      .setRequired(false),
  )
  .addAttachmentOption((option) =>
    option
      .setName('karya')
      .setDescription('Lampiran gambar karya yang dinilai (opsional)')
      .setRequired(false),
  );

export async function execute(interaction) {
  if (!interaction.guild) {
    await interaction.reply({ content: 'Command ini hanya bisa digunakan di dalam server.', ephemeral: true });
    return;
  }

  const isAdmin = interaction.memberPermissions?.has(PermissionFlagsBits.Administrator);

  if (!isAdmin) {
    await interaction.reply({
      content: 'Hanya **Admin** (`Administrator`) yang bisa menilai karya seni dan memberikan role ini.',
      ephemeral: true,
    });
    return;
  }

  const targetUser = interaction.options.getUser('member', true);
  const decision = interaction.options.getString('keputusan', true);
  const note = interaction.options.getString('catatan');
  const attachment = interaction.options.getAttachment('karya');

  await interaction.deferReply();

  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  if (!targetMember) {
    await interaction.editReply({
      content: `Member <@${targetUser.id}> tidak ditemukan di server ini.`,
    });
    return;
  }

  const result = await evaluateMemberArtRole({
    guild: interaction.guild,
    targetMember,
    decision,
    adminTag: interaction.user.tag,
  });

  const artworkUrl =
    attachment && attachment.contentType?.startsWith('image/') ? attachment.url : null;

  const embed = buildArtEvaluationEmbed({
    targetUser,
    adminUser: interaction.user,
    status: result.status,
    tierInfo: result.tierInfo,
    assignedRole: result.assignedRole,
    removedRoles: result.removedRoles,
    note,
    artworkUrl,
  });

  await interaction.editReply({
    content: `<@${targetUser.id}>`,
    embeds: [embed],
  });
}
