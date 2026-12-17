import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, signToken, type AuthedRequest } from '../lib/auth.js';
import {
  BADGE_CATALOG,
  ensureDailyQuests,
  getTodayKey,
  refreshHearts,
  sanitizeUser,
} from '../lib/gamification.js';

export const authRouter = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24)
    .regex(/^[a-zA-Z0-9_-]+$/, 'Only letters, numbers, underscores, and dashes'),
  email: z.string().trim().email('Valid email required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  displayName: z.string().trim().min(1).max(40).optional(),
  activeLanguage: z.string().optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Email or username required'),
  password: z.string().min(1, 'Password required'),
});

const profilePatchSchema = z.object({
  displayName: z.string().trim().min(1).max(40).optional(),
  avatarColor: z.string().trim().max(20).optional(),
  avatarIcon: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(180).optional(),
  activeLanguage: z.string().trim().max(20).optional(),
});

async function buildFullSession(userId: string) {
  let user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return null;
  user = await refreshHearts(user);
  await ensureDailyQuests(user.id);

  const dateKey = getTodayKey();
  const [completions, dailyQuests, badges, streakLogs] = await Promise.all([
    prisma.lessonCompletion.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: 'desc' },
    }),
    prisma.dailyQuest.findMany({
      where: { userId: user.id, dateKey },
      orderBy: { questType: 'asc' },
    }),
    prisma.userBadge.findMany({
      where: { userId: user.id },
      orderBy: { unlockedAt: 'desc' },
    }),
    prisma.streakLog.findMany({
      where: { userId: user.id },
      orderBy: { dateKey: 'desc' },
      take: 14,
    }),
  ]);

  return {
    user: sanitizeUser(user),
    completions,
    dailyQuests,
    badges,
    badgeCatalog: BADGE_CATALOG,
    streakLogs,
  };
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid input' });
    return;
  }
  const { username, email, password, displayName, activeLanguage } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const normalizedUsername = username.toLowerCase();

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: normalizedEmail }, { username: normalizedUsername }],
    },
  });
  if (existing) {
    res.status(409).json({
      error:
        existing.email === normalizedEmail
          ? 'An account with this email already exists'
          : 'This username is already taken',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: {
      username: normalizedUsername,
      email: normalizedEmail,
      passwordHash,
      displayName: displayName || username,
      activeLanguage: activeLanguage || 'python',
    },
  });

  const token = signToken({ userId: created.id, username: created.username });
  const session = await buildFullSession(created.id);
  res.status(201).json({ token, ...session });
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid credentials' });
    return;
  }

  const identifier = parsed.data.identifier.toLowerCase();
  const user = await prisma.user.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
  });

  if (!user) {
    res.status(401).json({ error: 'Invalid email/username or password' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: 'Invalid email/username or password' });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username });
  const session = await buildFullSession(user.id);
  res.json({ token, ...session });
});

authRouter.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  const session = await buildFullSession(req.auth!.userId);
  if (!session) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  res.json(session);
});

authRouter.patch('/profile', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = profilePatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid profile update' });
    return;
  }
  const updated = await prisma.user.update({
    where: { id: req.auth!.userId },
    data: parsed.data,
  });
  res.json({ user: sanitizeUser(updated) });
});
