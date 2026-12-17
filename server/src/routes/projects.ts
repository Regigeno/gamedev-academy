import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, type AuthedRequest } from '../lib/auth.js';
import { evaluateBadges } from '../lib/gamification.js';

export const projectsRouter = Router();

const projectSchema = z.object({
  title: z.string().trim().min(1, 'Title required').max(64),
  description: z.string().trim().max(240).optional().default(''),
  languageId: z.string().trim().min(1),
  canvasMode: z.enum(['grid', 'freeform']).default('freeform'),
  code: z.string(),
  blocksJson: z.string().nullable().optional(),
  sceneJson: z.string().nullable().optional(),
  isPublic: z.boolean().optional().default(true),
});

projectsRouter.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const projects = await prisma.savedProject.findMany({
    where: { userId: req.auth!.userId },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ projects });
});

projectsRouter.get('/community', requireAuth, async (_req, res) => {
  const projects = await prisma.savedProject.findMany({
    where: { isPublic: true },
    orderBy: [{ likes: 'desc' }, { updatedAt: 'desc' }],
    take: 24,
    include: {
      user: {
        select: {
          username: true,
          displayName: true,
          avatarColor: true,
          avatarIcon: true,
        },
      },
    },
  });
  res.json({ projects });
});

projectsRouter.post('/', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = projectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid project data' });
    return;
  }

  const project = await prisma.savedProject.create({
    data: {
      userId: req.auth!.userId,
      ...parsed.data,
    },
  });

  const newlyUnlockedBadges = await evaluateBadges(req.auth!.userId);
  res.status(201).json({ project, newlyUnlockedBadges });
});

projectsRouter.put('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = projectSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid update' });
    return;
  }

  const existing = await prisma.savedProject.findFirst({
    where: { id: String(req.params.id), userId: req.auth!.userId },
  });
  if (!existing) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }

  const project = await prisma.savedProject.update({
    where: { id: existing.id },
    data: parsed.data,
  });
  res.json({ project });
});

projectsRouter.delete('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const existing = await prisma.savedProject.findFirst({
    where: { id: String(req.params.id), userId: req.auth!.userId },
  });
  if (!existing) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  await prisma.savedProject.delete({ where: { id: existing.id } });
  res.json({ ok: true });
});

projectsRouter.post('/:id/like', requireAuth, async (req, res) => {
  const project = await prisma.savedProject.update({
    where: { id: String(req.params.id) },
    data: { likes: { increment: 1 } },
  });
  res.json({ project });
});
