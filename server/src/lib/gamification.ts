import type { User } from '@prisma/client';
import { prisma } from './prisma.js';

export const HEART_REGEN_MS = 30 * 60 * 1000;

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
}

export const BADGE_CATALOG: BadgeDef[] = [
  {
    id: 'first-lesson',
    title: 'Hello Game World',
    description: 'Complete your very first interactive lesson.',
    icon: 'sparkles',
    tier: 'bronze',
  },
  {
    id: 'perfect-coder',
    title: 'Zero-Bug Run',
    description: 'Finish a lesson with 100% accuracy and no mistakes.',
    icon: 'shield-check',
    tier: 'silver',
  },
  {
    id: 'streak-3',
    title: '3-Day Dev Streak',
    description: 'Code games for 3 consecutive days.',
    icon: 'flame',
    tier: 'bronze',
  },
  {
    id: 'streak-7',
    title: 'Indie Dedication',
    description: 'Maintain a 7-day coding streak.',
    icon: 'zap',
    tier: 'gold',
  },
  {
    id: 'polyglot-3',
    title: 'Multi-Engine Dev',
    description: 'Complete lessons in at least 3 different languages.',
    icon: 'layers',
    tier: 'silver',
  },
  {
    id: 'polyglot-8',
    title: 'Grandmaster Polyglot',
    description: 'Complete lessons across all 8 game-dev languages.',
    icon: 'crown',
    tier: 'diamond',
  },
  {
    id: 'xp-500',
    title: 'Level 5 Scripter',
    description: 'Earn 500 total XP.',
    icon: 'trophy',
    tier: 'silver',
  },
  {
    id: 'xp-2000',
    title: 'Arcade Architect',
    description: 'Earn 2,000 total XP.',
    icon: 'rocket',
    tier: 'gold',
  },
  {
    id: 'sandbox-creator',
    title: 'Game Maker',
    description: 'Save your first custom 2D game in the Sandbox.',
    icon: 'gamepad-2',
    tier: 'bronze',
  },
  {
    id: 'specialized-master',
    title: 'Engine Specialist',
    description: 'Complete a lesson in Scratch, Luau, or GDScript.',
    icon: 'cpu',
    tier: 'silver',
  },
];

export function getTodayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getYesterdayKey(date = new Date()): string {
  const prev = new Date(date.getTime() - 24 * 60 * 60 * 1000);
  return prev.toISOString().slice(0, 10);
}

export function computeLevel(xp: number): number {
  return Math.max(1, Math.floor(xp / 120) + 1);
}

export function computeLeague(weeklyXp: number): string {
  if (weeklyXp >= 1200) return 'Diamond';
  if (weeklyXp >= 750) return 'Sapphire';
  if (weeklyXp >= 400) return 'Gold';
  if (weeklyXp >= 150) return 'Silver';
  return 'Bronze';
}

export async function refreshHearts(user: User): Promise<User> {
  if (user.hearts >= user.maxHearts) return user;
  const elapsed = Date.now() - new Date(user.heartsUpdatedAt).getTime();
  const gained = Math.floor(elapsed / HEART_REGEN_MS);
  if (gained <= 0) return user;
  const nextHearts = Math.min(user.maxHearts, user.hearts + gained);
  const nextUpdatedAt =
    nextHearts >= user.maxHearts
      ? new Date()
      : new Date(new Date(user.heartsUpdatedAt).getTime() + gained * HEART_REGEN_MS);

  return prisma.user.update({
    where: { id: user.id },
    data: { hearts: nextHearts, heartsUpdatedAt: nextUpdatedAt },
  });
}

export async function ensureDailyQuests(userId: string): Promise<void> {
  const dateKey = getTodayKey();
  const existing = await prisma.dailyQuest.findMany({
    where: { userId, dateKey },
  });
  if (existing.length > 0) return;

  const templates = [
    {
      questType: 'earn_xp',
      title: 'XP Sprint',
      description: 'Earn 60 XP from lessons or practice today.',
      target: 60,
      rewardXp: 30,
      rewardGems: 25,
    },
    {
      questType: 'complete_lessons',
      title: 'Game Loop Builder',
      description: 'Complete 2 interactive lessons today.',
      target: 2,
      rewardXp: 40,
      rewardGems: 35,
    },
    {
      questType: 'perfect_lesson',
      title: 'Clean Compile',
      description: 'Complete 1 lesson with 90%+ accuracy.',
      target: 1,
      rewardXp: 35,
      rewardGems: 30,
    },
  ];

  for (const q of templates) {
    await prisma.dailyQuest.upsert({
      where: {
        userId_dateKey_questType: {
          userId,
          dateKey,
          questType: q.questType,
        },
      },
      update: {},
      create: {
        userId,
        dateKey,
        ...q,
      },
    });
  }
}

export async function evaluateBadges(userId: string): Promise<BadgeDef[]> {
  const [user, completions, existingBadges, projectCount] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.lessonCompletion.findMany({ where: { userId } }),
    prisma.userBadge.findMany({ where: { userId } }),
    prisma.savedProject.count({ where: { userId } }),
  ]);

  if (!user) return [];

  const owned = new Set(existingBadges.map((b) => b.badgeId));
  const distinctLanguages = new Set(completions.map((c) => c.languageId));
  const hasPerfect = completions.some((c) => c.bestScore >= 100);
  const hasSpecialized = completions.some((c) =>
    ['scratch', 'luau', 'gdscript'].includes(c.languageId),
  );

  const checks: Record<string, boolean> = {
    'first-lesson': completions.length >= 1,
    'perfect-coder': hasPerfect,
    'streak-3': user.streak >= 3 || user.longestStreak >= 3,
    'streak-7': user.streak >= 7 || user.longestStreak >= 7,
    'polyglot-3': distinctLanguages.size >= 3,
    'polyglot-8': distinctLanguages.size >= 8,
    'xp-500': user.xp >= 500,
    'xp-2000': user.xp >= 2000,
    'sandbox-creator': projectCount >= 1,
    'specialized-master': hasSpecialized,
  };

  const newlyUnlocked: BadgeDef[] = [];
  for (const badge of BADGE_CATALOG) {
    if (!owned.has(badge.id) && checks[badge.id]) {
      await prisma.userBadge.create({
        data: { userId, badgeId: badge.id },
      });
      newlyUnlocked.push(badge);
    }
  }
  return newlyUnlocked;
}

export function sanitizeUser(user: User) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    displayName: user.displayName,
    avatarColor: user.avatarColor,
    avatarIcon: user.avatarIcon,
    bio: user.bio,
    xp: user.xp,
    weeklyXp: user.weeklyXp,
    level: user.level,
    streak: user.streak,
    longestStreak: user.longestStreak,
    lastActiveDate: user.lastActiveDate,
    hearts: user.hearts,
    maxHearts: user.maxHearts,
    heartsUpdatedAt: user.heartsUpdatedAt,
    gems: user.gems,
    activeLanguage: user.activeLanguage,
    league: user.league,
    createdAt: user.createdAt,
  };
}
