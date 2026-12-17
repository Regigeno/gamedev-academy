import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, type AuthedRequest } from '../lib/auth.js';

export const leaderboardRouter = Router();

leaderboardRouter.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const me = await prisma.user.findUnique({ where: { id: req.auth!.userId } });
  if (!me) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const scope = req.query.scope === 'global' ? 'global' : 'league';
  const users = await prisma.user.findMany({
    where: scope === 'league' ? { league: me.league } : {},
    orderBy: [{ weeklyXp: 'desc' }, { xp: 'desc' }],
    take: 30,
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarColor: true,
      avatarIcon: true,
      xp: true,
      weeklyXp: true,
      level: true,
      streak: true,
      league: true,
      activeLanguage: true,
    },
  });

  res.json({
    league: me.league,
    scope,
    entries: users.map((u, idx) => ({
      rank: idx + 1,
      ...u,
      isCurrentUser: u.id === me.id,
    })),
  });
});
