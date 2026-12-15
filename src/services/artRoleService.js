import { PermissionFlagsBits } from 'discord.js';

export const ART_ROLE_TIERS = [
  {
    key: 'pemula',
    name: 'Pemula Seni',
    color: 0x57f287,
    description: 'Tahap awal / dasar karya seni',
  },
  {
    key: 'lanjutan',
    name: 'Lanjutan Seni',
    color: 0x3498db,
    description: 'Tahap menengah dengan teknik yang mulai matang',
  },
  {
    key: 'hard',
    name: 'Hard Seni',
    color: 0x9b59b6,
    description: 'Tahap mahir dengan detail dan komposisi kuat',
  },
  {
    key: 'profesional',
    name: 'Profesional Seni',
    color: 0xf1c40f,
    description: 'Tahap profesional dengan kualitas karya tinggi',
  },
];

export const ART_TIER_MAP = new Map(ART_ROLE_TIERS.map((tier) => [tier.key, tier]));

/**
 * Find an existing guild role matching a tier name (case-insensitive).
 * @param {import('discord.js').Guild} guild
 * @param {string} roleName
 */
export function findArtRoleByName(guild, roleName) {
  const normalized = roleName.trim().toLowerCase();
  return guild.roles.cache.find((role) => role.name.trim().toLowerCase() === normalized) || null;
}

/**
 * Check whether the bot has ManageRoles permission in the guild.
 * @param {import('discord.js').Guild} guild
 */
export function assertBotCanManageRoles(guild) {
  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    throw new Error('Bot tidak memiliki permission **Manage Roles** di server ini.');
  }
  return me;
}

/**
 * Ensure all 4 art tier roles exist in the guild, creating any missing ones.
 * @param {import('discord.js').Guild} guild
 */
export async function ensureArtRoles(guild) {
  assertBotCanManageRoles(guild);
  await guild.roles.fetch();

  const created = [];
  const existing = [];
  const rolesByKey = new Map();

  for (const tier of ART_ROLE_TIERS) {
    let role = findArtRoleByName(guild, tier.name);
    if (role) {
      existing.push(role);
    } else {
      role = await guild.roles.create({
        name: tier.name,
        color: tier.color,
        reason: 'Setup otomatis role penilaian seni oleh bot',
      });
      created.push(role);
    }
    rolesByKey.set(tier.key, role);
  }

  return { created, existing, rolesByKey };
}

/**
 * Evaluate a member's artwork and assign, reject, or revoke their art tier role.
 * @param {{
 *   guild: import('discord.js').Guild,
 *   targetMember: import('discord.js').GuildMember,
 *   decision: 'pemula' | 'lanjutan' | 'hard' | 'profesional' | 'tolak' | 'cabut',
 *   adminTag?: string,
 * }} params
 */
export async function evaluateMemberArtRole({ guild, targetMember, decision, adminTag = 'Admin' }) {
  const me = assertBotCanManageRoles(guild);

  if (decision === 'tolak') {
    return {
      status: 'rejected',
      tierInfo: null,
      assignedRole: null,
      removedRoles: [],
    };
  }

  await guild.roles.fetch();

  if (decision === 'cabut') {
    const memberArtRoles = ART_ROLE_TIERS.map((tier) => findArtRoleByName(guild, tier.name)).filter(
      (role) => role && targetMember.roles.cache.has(role.id),
    );

    for (const role of memberArtRoles) {
      if (me.roles.highest.comparePositionTo(role) <= 0) {
        throw new Error(
          `Posisi role bot harus lebih tinggi dari **${role.name}** agar bisa mencabut role tersebut.`,
        );
      }
    }

    if (memberArtRoles.length > 0) {
      await targetMember.roles.remove(memberArtRoles, `Role seni dicabut oleh ${adminTag}`);
    }

    return {
      status: 'revoked',
      tierInfo: null,
      assignedRole: null,
      removedRoles: memberArtRoles,
    };
  }

  const tierInfo = ART_TIER_MAP.get(decision);
  if (!tierInfo) {
    throw new Error(`Keputusan penilaian tidak dikenal: ${decision}`);
  }

  const { rolesByKey } = await ensureArtRoles(guild);
  const targetRole = rolesByKey.get(tierInfo.key);

  if (me.roles.highest.comparePositionTo(targetRole) <= 0) {
    throw new Error(
      `Posisi role bot harus lebih tinggi dari **${targetRole.name}** di Server Settings > Roles.`,
    );
  }

  const rolesToRemove = [];
  for (const [key, role] of rolesByKey.entries()) {
    if (key !== tierInfo.key && targetMember.roles.cache.has(role.id)) {
      if (me.roles.highest.comparePositionTo(role) <= 0) {
        throw new Error(
          `Posisi role bot harus lebih tinggi dari **${role.name}** untuk mengganti role seni member.`,
        );
      }
      rolesToRemove.push(role);
    }
  }

  if (rolesToRemove.length > 0) {
    await targetMember.roles.remove(
      rolesToRemove,
      `Penilaian seni oleh ${adminTag}: ganti ke ${targetRole.name}`,
    );
  }

  if (!targetMember.roles.cache.has(targetRole.id)) {
    await targetMember.roles.add(targetRole, `Penilaian seni oleh ${adminTag}: ${targetRole.name}`);
  }

  return {
    status: 'approved',
    tierInfo,
    assignedRole: targetRole,
    removedRoles: rolesToRemove,
  };
}
