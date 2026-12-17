import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, type AuthedRequest } from '../lib/auth.js';
import {
  computeLeague,
  computeLevel,
  ensureDailyQuests,
  evaluateBadges,
  getTodayKey,
  sanitizeUser,
} from '../lib/gamification.js';

export const questsRouter = Router();

questsRouter.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;
  await ensureDailyQuests(userId);
  const dailyQuests = await prisma.dailyQuest.findMany({
    where: { userId, dateKey: getTodayKey() },
    orderBy: { questType: 'asc' },
  });
  res.json({ dailyQuests });
});

questsRouter.post('/:id/claim', requireAuth, async (req: AuthedRequest, res) => {
  const userId = req.auth!.userId;
  const questId = String(req.params.id);
  const quest = await prisma.dailyQuest.findFirst({
    where: { id: questId, userId },
  });
  if (!quest) {
    res.status(404).json({ error: 'Quest not found' });
    return;
  }
  if (quest.claimed) {
    res.status(400).json({ error: 'Quest already claimed' });
    return;
  }
  if (quest.progress < quest.target) {
    res.status(400).json({ error: 'Quest not yet complete' });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  await prisma.dailyQuest.update({
    where: { id: quest.id },
    data: { claimed: true },
  });

  const nextXp = user.xp + quest.rewardXp;
  const nextWeeklyXp = user.weeklyXp + quest.rewardXp;
  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      xp: nextXp,
      weeklyXp: nextWeeklyXp,
      level: computeLevel(nextXp),
      league: computeLeague(nextWeeklyXp),
      gems: user.gems + quest.rewardGems,
    },
  });

  const newlyUnlockedBadges = await evaluateBadges(userId);
  const dailyQuests = await prisma.dailyQuest.findMany({
    where: { userId, dateKey: getTodayKey() },
    orderBy: { questType: 'asc' },
  });

  res.json({
    user: sanitizeUser(updatedUser),
    dailyQuests,
    newlyUnlockedBadges,
  });
});
