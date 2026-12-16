import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  OverwriteType,
  PermissionFlagsBits,
} from 'discord.js';
import { config } from '../config.js';

export const TICKET_CLAIM_PREFIX = 'ticket_claim:';
export const TICKET_RESOLVE_PREFIX = 'ticket_resolve:';

const COLOR_PENDING = 0xfee75c; // Yellow
const COLOR_CLAIMED = 0x5865f2; // Blurple
const COLOR_RESOLVED = 0x57f287; // Green

/**
 * Determine whether a newly created guild channel is a ticket channel.
 * @param {import('discord.js').GuildBasedChannel} channel
 * @param {string[]} prefixes
 */
export function isTicketChannel(channel, prefixes = config.ticketChannelPrefixes) {
  if (!channel || channel.type !== ChannelType.GuildText) return false;
  const name = channel.name.toLowerCase();
  if (name.includes('reports')) return false;
  return prefixes.some((prefix) => name.startsWith(prefix));
}

/**
 * Find the #reports channel in the guild.
 * @param {import('discord.js').Guild} guild
 * @param {string} configuredId
 */
export function findReportsChannel(guild, configuredId = config.reportsChannelId) {
  if (configuredId) {
    const byId = guild.channels.cache.get(configuredId);
    if (byId) return byId;
  }
  return (
    guild.channels.cache.find(
      (ch) => ch.type === ChannelType.GuildText && ch.name.toLowerCase().includes('reports'),
    ) || null
  );
}

/**
 * Find the #staff-logs channel in the guild (optional).
 * @param {import('discord.js').Guild} guild
 */
export function findStaffLogsChannel(guild) {
  return (
    guild.channels.cache.find(
      (ch) => ch.type === ChannelType.GuildText && ch.name.toLowerCase().includes('staff-logs'),
    ) || null
  );
}

/**
 * Find the Head Admin role in the guild.
 * @param {import('discord.js').Guild} guild
 * @param {string} configuredId
 */
export function findHeadAdminRole(guild, configuredId = config.headAdminRoleId) {
  if (configuredId) {
    const byId = guild.roles.cache.get(configuredId);
    if (byId) return byId;
  }
  return guild.roles.cache.find((role) => role.name.toLowerCase().includes('head admin')) || null;
}

/**
 * Check if a guild member is authorized to answer/claim tickets.
 * @param {import('discord.js').GuildMember | null} member
 */
export function isTicketStaff(member) {
  if (!member) return false;
  if (
    member.permissions?.has(PermissionFlagsBits.Administrator) ||
    member.permissions?.has(PermissionFlagsBits.ManageChannels) ||
    member.permissions?.has(PermissionFlagsBits.ManageMessages)
  ) {
    return true;
  }

  return (
    member.roles?.cache?.some((role) => {
      const name = role.name.toLowerCase();
      return (
        name.includes('owner') ||
        name.includes('head admin') ||
        name.includes('admin') ||
        name.includes('moderator')
      );
    }) ?? false
  );
}

/**
 * Try to detect the ticket creator's Discord user ID from channel permission overwrites or topic.
 * @param {import('discord.js').GuildBasedChannel} channel
 */
export function detectTicketCreatorId(channel) {
  const botId = channel.client?.user?.id;
  const overwrites = channel.permissionOverwrites?.cache;

  if (overwrites) {
    for (const overwrite of overwrites.values()) {
      if (overwrite.type === OverwriteType.Member && overwrite.id !== botId) {
        const member = channel.guild?.members?.cache?.get(overwrite.id);
        if (!member?.user?.bot) {
          return overwrite.id;
        }
      }
    }
  }

  if (typeof channel.topic === 'string') {
    const match = channel.topic.match(/\b(\d{17,20})\b/);
    if (match) return match[1];
  }

  return null;
}

/**
 * Build the automatic ticket format embed sent into newly created ticket channels.
 * @param {string | null} creatorId
 */
export function buildTicketFormatEmbed(creatorId = null) {
  const greeting = creatorId
    ? `Halo <@${creatorId}> (ID: \`${creatorId}\`), silakan pilih & isi salah satu format di bawah ini sesuai keperluan tiket kamu:`
    : 'Halo, silakan pilih & isi salah satu format di bawah ini sesuai keperluan tiket kamu:';

  return new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('📋 Format Pengaduan & Pengambilan Role')
    .setDescription(greeting)
    .addFields(
      {
        name: '🚨 1. Format Report Orang Rusuh / Pelanggaran',
        value: [
          '• **Nama / Username Pelaku:**',
          '• **ID Number Pelaku** *(jika sudah berteman / tersedia)*:',
          '• **Kronologi Kejadian:**',
          '• **Bukti Foto / Screenshot:** *(wajib dilampirkan di chat ini)*',
        ].join('\n'),
        inline: false,
      },
      {
        name: '🎨 2. Format Pengambilan Role (Seni / Spesial)',
        value: [
          '• **Role yang Diajukan:** *(contoh: Pemula Seni / Lanjutan Seni / Hard Seni / Profesional Seni)*',
          '• **Bukti Pendukung:** *(kirim gambar karya, video proses/WIP, atau sertifikat untuk dipertimbangkan Admin & Head Admin)*',
          '• **Catatan Tambahan** *(opsional)*:',
        ].join('\n'),
        inline: false,
      },
    )
    .setFooter({ text: 'Admin & Head Admin akan segera menjawab panggilan tiket kamu' })
    .setTimestamp();
}

/**
 * Build the notification payload (content, embed, buttons) for #reports.
 * @param {{
 *   guildId: string,
 *   channelId: string,
 *   channelName: string,
 *   creatorId?: string | null,
 *   creatorAvatarUrl?: string | null,
 *   creatorTag?: string | null,
 *   headAdminRole?: { id: string } | null,
 *   status?: 'pending' | 'claimed' | 'resolved',
 *   adminUser?: { id: string, tag?: string, username?: string } | null,
 *   createdAtUnix?: number,
 *   updatedAtUnix?: number,
 * }} params
 */
export function buildTicketReportPayload({
  guildId,
  channelId,
  channelName,
  creatorId = null,
  creatorAvatarUrl = null,
  creatorTag = null,
  headAdminRole = null,
  status = 'pending',
  adminUser = null,
  createdAtUnix = Math.floor(Date.now() / 1000),
  updatedAtUnix = null,
}) {
  const mentionText = headAdminRole ? `<@&${headAdminRole.id}>` : '@Head Admin';
  const ticketUrl = `https://discord.com/channels/${guildId}/${channelId}`;

  let color = COLOR_PENDING;
  let statusLabel = '⏳ Menunggu Admin';
  let title = `🚨 Panggilan Tiket Baru: #${channelName}`;

  if (status === 'claimed') {
    color = COLOR_CLAIMED;
    statusLabel = '✅ Sedang Ditangani';
    title = `💬 Panggilan Tiket Dijawab: #${channelName}`;
  } else if (status === 'resolved') {
    color = COLOR_RESOLVED;
    statusLabel = '🔒 Selesai';
    title = `✅ Tiket Selesai: #${channelName}`;
  }

  const adminTag = adminUser?.tag || adminUser?.username || '';
  const adminValue = adminUser
    ? `<@${adminUser.id}>${adminTag ? ` (\`${adminTag}\`)` : ''}`
    : '_Belum ada_';
  const creatorValue = creatorId ? `<@${creatorId}> (\`${creatorId}\`)` : '_Lihat di channel tiket_';

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(`Tiket baru dibuat di <#${channelId}>. Klik tombol di bawah untuk menjawab panggilan reports.`)
    .addFields(
      { name: '🆔 ID Number Pengguna', value: creatorValue, inline: false },
      { name: '📌 Status', value: statusLabel, inline: true },
      { name: '🛡️ Admin Bertugas', value: adminValue, inline: true },
      { name: '🕒 Dibuat', value: `<t:${createdAtUnix}:F>`, inline: false },
    )
    .setFooter({ text: `Ticket ID: ${channelId}` })
    .setTimestamp();

  if (creatorAvatarUrl) {
    embed.setThumbnail(creatorAvatarUrl);
    if (creatorTag) {
      embed.setAuthor({ name: creatorTag, iconURL: creatorAvatarUrl });
    }
  }

  if (updatedAtUnix) {
    embed.addFields({
      name: status === 'resolved' ? '🏁 Diselesaikan' : '✋ Dijawab Pada',
      value: `<t:${updatedAtUnix}:F>`,
      inline: false,
    });
  }

  const actionButton =
    status === 'pending'
      ? new ButtonBuilder()
          .setCustomId(`${TICKET_CLAIM_PREFIX}${channelId}`)
          .setLabel('Jawab Panggilan Reports')
          .setEmoji('✋')
          .setStyle(ButtonStyle.Primary)
      : status === 'claimed'
        ? new ButtonBuilder()
            .setCustomId(`${TICKET_RESOLVE_PREFIX}${channelId}`)
            .setLabel('Tandai Selesai')
            .setEmoji('✅')
            .setStyle(ButtonStyle.Success)
        : new ButtonBuilder()
            .setCustomId(`${TICKET_RESOLVE_PREFIX}${channelId}`)
            .setLabel('Sudah Selesai')
            .setEmoji('🔒')
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true);

  const linkButton = new ButtonBuilder()
    .setLabel('Buka Channel Tiket')
    .setStyle(ButtonStyle.Link)
    .setURL(ticketUrl);

  const row = new ActionRowBuilder().addComponents(actionButton, linkButton);

  return {
    content: `${mentionText} ada panggilan tiket baru di <#${channelId}>`,
    embeds: [embed],
    components: [row],
  };
}

/**
 * Fetch the ticket creator's user info (avatar & tag) if available.
 * @param {import('discord.js').Guild} guild
 * @param {string | null} creatorId
 */
async function resolveCreatorProfile(guild, creatorId) {
  if (!creatorId) return { creatorAvatarUrl: null, creatorTag: null };
  const member = await guild.members?.fetch?.(creatorId).catch(() => null);
  const user = member?.user || (await guild.client?.users?.fetch?.(creatorId).catch(() => null));
  if (!user) return { creatorAvatarUrl: null, creatorTag: null };
  return {
    creatorAvatarUrl: typeof user.displayAvatarURL === 'function' ? user.displayAvatarURL({ size: 512 }) : null,
    creatorTag: user.tag || user.username || null,
  };
}

/**
 * Send a notification to #reports and auto-send the ticket format into the new ticket channel.
 * @param {import('discord.js').GuildBasedChannel} channel
 */
export async function handleNewTicketChannel(channel) {
  if (!isTicketChannel(channel)) return null;

  const guild = channel.guild;
  const creatorId = detectTicketCreatorId(channel);
  const { creatorAvatarUrl, creatorTag } = await resolveCreatorProfile(guild, creatorId);

  // Send automatic complaint/role application format into the new ticket channel
  if (channel.isTextBased?.()) {
    const formatEmbed = buildTicketFormatEmbed(creatorId);
    await channel
      .send({
        content: creatorId ? `<@${creatorId}>` : undefined,
        embeds: [formatEmbed],
      })
      .catch((err) => console.warn('[TicketReport] Gagal kirim format otomatis ke tiket:', err.message));
  }

  const reportsChannel = findReportsChannel(guild);
  if (!reportsChannel) {
    console.warn('[TicketReport] Channel #reports tidak ditemukan.');
    return null;
  }

  const headAdminRole = findHeadAdminRole(guild);
  const payload = buildTicketReportPayload({
    guildId: guild.id,
    channelId: channel.id,
    channelName: channel.name,
    creatorId,
    creatorAvatarUrl,
    creatorTag,
    headAdminRole,
    status: 'pending',
    createdAtUnix: Math.floor((channel.createdTimestamp || Date.now()) / 1000),
  });

  return reportsChannel.send(payload);
}

/**
 * Handle button interactions for claiming or resolving a ticket.
 * @param {import('discord.js').ButtonInteraction} interaction
 * @param {import('../utils/stateStore.js').StateStore} stateStore
 */
export async function handleTicketButtonInteraction(interaction, stateStore) {
  const { customId } = interaction;
  const isClaim = customId.startsWith(TICKET_CLAIM_PREFIX);
  const isResolve = customId.startsWith(TICKET_RESOLVE_PREFIX);
  if (!isClaim && !isResolve) return false;

  if (!isTicketStaff(interaction.member)) {
    await interaction.reply({
      content: 'Hanya **Owner / Head Admin / Admin / Moderator** yang dapat mengambil atau menjawab tiket ini.',
      ephemeral: true,
    });
    return true;
  }

  const channelId = isClaim
    ? customId.slice(TICKET_CLAIM_PREFIX.length)
    : customId.slice(TICKET_RESOLVE_PREFIX.length);

  const guild = interaction.guild;
  const ticketChannel =
    guild.channels.cache.get(channelId) || (await guild.channels.fetch(channelId).catch(() => null));
  const channelName = ticketChannel?.name || channelId;
  const status = isClaim ? 'claimed' : 'resolved';
  const nowUnix = Math.floor(Date.now() / 1000);

  stateStore.recordTicketDuty({
    channelId,
    channelName,
    adminId: interaction.user.id,
    adminTag: interaction.user.tag,
    status,
  });

  const headAdminRole = findHeadAdminRole(guild);
  const creatorId = ticketChannel ? detectTicketCreatorId(ticketChannel) : null;
  const { creatorAvatarUrl, creatorTag } = await resolveCreatorProfile(guild, creatorId);
  const createdAtUnix = ticketChannel?.createdTimestamp
    ? Math.floor(ticketChannel.createdTimestamp / 1000)
    : nowUnix;

  const updatedPayload = buildTicketReportPayload({
    guildId: guild.id,
    channelId,
    channelName,
    creatorId,
    creatorAvatarUrl,
    creatorTag,
    headAdminRole,
    status,
    adminUser: interaction.user,
    createdAtUnix,
    updatedAtUnix: nowUnix,
  });

  await interaction.update(updatedPayload);

  if (ticketChannel?.isTextBased?.()) {
    const notice = isClaim
      ? `👋 Tiket ini diambil dan sedang dijawab oleh **Admin bertugas**: <@${interaction.user.id}>.`
      : `✅ Tiket ini ditandai **Selesai** oleh <@${interaction.user.id}>.`;
    await ticketChannel.send(notice).catch(() => {});
  }

  const staffLogs = findStaffLogsChannel(guild);
  if (staffLogs) {
    const actionText = isClaim ? 'mengambil & menjawab' : 'menyelesaikan';
    await staffLogs
      .send(`📝 **Catatan Tugas Tiket:** <@${interaction.user.id}> (${interaction.user.tag}) ${actionText} tiket <#${channelId}> (\`#${channelName}\`).`)
      .catch(() => {});
  }

  return true;
}
