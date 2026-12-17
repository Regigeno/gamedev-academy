import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, type AuthedRequest } from '../lib/auth.js';
import {
  computeLeague,
  computeLevel,
  ensureDailyQuests,
  evaluateBadges,
  getTodayKey,
  getYesterdayKey,
  refreshHearts,
  sanitizeUser,
} from '../lib/gamification.js';

export const progressRouter = Router();

const completeLessonSchema = z.object({
  languageId: z.string().min(1),
  unitId: z.string().min(1),
  lessonId: z.string().min(1),
  score: z.number().int().min(0).max(100),
  baseXp: z.number().int().min(5).max(200).default(25),
  comboBonus: z.number().int().min(0).max(100).default(0),
});

progressRouter.post('/complete-lesson', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = completeLessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid payload' });
    return;
  }

  const userId = req.auth!.userId;
  const { languageId, unitId, lessonId, score, baseXp, comboBonus } = parsed.data;
  const existingUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!existingUser) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const user = await refreshHearts(existingUser);
  const existingCompletion = await prisma.lessonCompletion.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });

  const perfectBonus = score >= 100 ? 15 : 0;
  const rawXp = baseXp + comboBonus + perfectBonus;
  const earnedXp = existingCompletion ? Math.max(10, Math.round(rawXp * 0.5)) : rawXp;
  const gemsEarned = existingCompletion ? 5 : score >= 100 ? 20 : 10;
  const stars = score >= 95 ? 3 : score >= 75 ? 2 : 1;

  await prisma.lessonCompletion.upsert({
    where: { userId_lessonId: { userId, lessonId } },
    update: {
      stars: Math.max(existingCompletion?.stars ?? 0, stars),
      bestScore: Math.max(existingCompletion?.bestScore ?? 0, score),
      xpEarned: (existingCompletion?.xpEarned ?? 0) + earnedXp,
      attempts: (existingCompletion?.attempts ?? 0) + 1,
      completedAt: new Date(),
    },
    create: {
      userId,
      languageId,
      unitId,
      lessonId,
      stars,
      bestScore: score,
      xpEarned: earnedXp,
    },
  });

  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  let nextStreak = user.streak;
  if (user.lastActiveDate !== today) {
    nextStreak = user.lastActiveDate === yesterday ? user.streak + 1 : 1;
  }
  const nextLongestStreak = Math.max(user.longestStreak, nextStreak);
  const nextXp = user.xp + earnedXp;
  const nextWeeklyXp = user.weeklyXp + earnedXp;
  const nextLevel = computeLevel(nextXp);
  const nextLeague = computeLeague(nextWeeklyXp);

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      xp: nextXp,
      weeklyXp: nextWeeklyXp,
      level: nextLevel,
      league: nextLeague,
      gems: user.gems + gemsEarned,
      streak: nextStreak,
      longestStreak: nextLongestStreak,
      lastActiveDate: today,
      activeLanguage: languageId,
    },
  });

  await prisma.streakLog.upsert({
    where: { userId_dateKey: { userId, dateKey: today } },
    update: {
      xpEarned: { increment: earnedXp },
      lessonsDone: { increment: 1 },
    },
    create: {
      userId,
      dateKey: today,
      xpEarned: earnedXp,
      lessonsDone: 1,
    },
  });

  await ensureDailyQuests(userId);
  const todayQuests = await prisma.dailyQuest.findMany({
    where: { userId, dateKey: today },
  });

  for (const quest of todayQuests) {
    let delta = 0;
    if (quest.questType === 'earn_xp') delta = earnedXp;
    if (quest.questType === 'complete_lessons') delta = 1;
    if (quest.questType === 'perfect_lesson' && score >= 90) delta = 1;
    if (delta > 0 && quest.progress < quest.target) {
      await prisma.dailyQuest.update({
        where: { id: quest.id },
        data: { progress: Math.min(quest.target, quest.progress + delta) },
      });
    }
  }

  const newlyUnlockedBadges = await evaluateBadges(userId);
  const [completions, dailyQuests, badges, streakLogs] = await Promise.all([
    prisma.lessonCompletion.findMany({ where: { userId } }),
    prisma.dailyQuest.findMany({ where: { userId, dateKey: today } }),
    prisma.userBadge.findMany({ where: { userId } }),
    prisma.streakLog.findMany({ where: { userId }, orderBy: { dateKey: 'desc' }, take: 14 }),
  ]);

  res.json({
    earnedXp,
    gemsEarned,
    stars,
    leveledUp: nextLevel > user.level,
    newlyUnlockedBadges,
    user: sanitizeUser(updatedUser),
    completions,
    dailyQuests,
    badges,
    streakLogs,
  });
});

progressRouter.post('/lose-heart', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const refreshed = await refreshHearts(user);
  const nextHearts = Math.max(0, refreshed.hearts - 1);
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      hearts: nextHearts,
      heartsUpdatedAt: refreshed.hearts === refreshed.maxHearts ? new Date() : refreshed.heartsUpdatedAt,
    },
  });
  res.json({ user: sanitizeUser(updated) });
});

progressRouter.post('/practice-refill', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const nextHearts = Math.min(user.maxHearts, user.hearts + 2);
  const bonusXp = 15;
  const nextXp = user.xp + bonusXp;
  const nextWeeklyXp = user.weeklyXp + bonusXp;
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      hearts: nextHearts,
      heartsUpdatedAt: new Date(),
      xp: nextXp,
      weeklyXp: nextWeeklyXp,
      level: computeLevel(nextXp),
      league: computeLeague(nextWeeklyXp),
    },
  });
  res.json({ user: sanitizeUser(updated), bonusXp });
});

progressRouter.post('/buy-refill', requireAuth, async (req: AuthedRequest, res) => {
  const COST = 50;
  const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  if (user.hearts >= user.maxHearts) {
    res.status(400).json({ error: 'Hearts are already full' });
    return;
  }
  if (user.gems < COST) {
    res.status(400).json({ error: `Need ${COST} gems to refill hearts` });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      hearts: user.maxHearts,
      heartsUpdatedAt: new Date(),
      gems: user.gems - COST,
    },
  });
  res.json({ user: sanitizeUser(updated) });
});
