import type {
  BadgeDef,
  DailyQuest,
  LanguageId,
  LeaderboardEntry,
  LessonCompletion,
  SavedProject,
  StreakLog,
  UserBadge,
  UserProfile,
} from '../types';
import type { SessionResponse } from './api';

const DB_KEY = 'gamedev_academy_static_db_v1';

const BADGE_CATALOG: BadgeDef[] = [
  { id: 'first-lesson', title: 'Hello Game World', description: 'Complete your very first interactive lesson.', icon: 'sparkles', tier: 'bronze' },
  { id: 'perfect-coder', title: 'Zero-Bug Run', description: 'Finish a lesson with 100% accuracy and no mistakes.', icon: 'shield-check', tier: 'silver' },
  { id: 'streak-3', title: '3-Day Dev Streak', description: 'Code games for 3 consecutive days.', icon: 'flame', tier: 'bronze' },
  { id: 'streak-7', title: 'Indie Dedication', description: 'Maintain a 7-day coding streak.', icon: 'zap', tier: 'gold' },
  { id: 'polyglot-3', title: 'Multi-Engine Dev', description: 'Complete lessons in at least 3 different languages.', icon: 'layers', tier: 'silver' },
  { id: 'polyglot-8', title: 'Grandmaster Polyglot', description: 'Complete lessons across all 8 game-dev languages.', icon: 'crown', tier: 'diamond' },
  { id: 'xp-500', title: 'Level 5 Scripter', description: 'Earn 500 total XP.', icon: 'trophy', tier: 'silver' },
  { id: 'xp-2000', title: 'Arcade Architect', description: 'Earn 2,000 total XP.', icon: 'rocket', tier: 'gold' },
  { id: 'sandbox-creator', title: 'Game Maker', description: 'Save your first custom 2D game in the Sandbox.', icon: 'gamepad-2', tier: 'bronze' },
  { id: 'specialized-master', title: 'Engine Specialist', description: 'Complete a lesson in Scratch, Luau, or GDScript.', icon: 'cpu', tier: 'silver' },
];

interface StoredAccount extends UserProfile {
  password: string;
}

interface StaticDB {
  users: StoredAccount[];
  completions: LessonCompletion[];
  dailyQuests: Array<DailyQuest & { userId: string }>;
  badges: Array<UserBadge & { userId: string }>;
  projects: SavedProject[];
  streakLogs: Array<StreakLog & { userId: string }>;
}

const todayKey = () => new Date().toISOString().slice(0, 10);
const yesterdayKey = () => new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const computeLevel = (xp: number) => Math.max(1, Math.floor(xp / 120) + 1);
const computeLeague = (weeklyXp: number) =>
  weeklyXp >= 1200 ? 'Diamond' : weeklyXp >= 750 ? 'Sapphire' : weeklyXp >= 400 ? 'Gold' : weeklyXp >= 150 ? 'Silver' : 'Bronze';

function createInitialDB(): StaticDB {
  const now = new Date().toISOString();
  const users: StoredAccount[] = [
    {
      id: 'seed_aria',
      username: 'pixel_aria',
      email: 'aria@gamedev.academy',
      password: 'demo1234',
      displayName: 'Aria Pixel',
      avatarColor: '#ce82ff',
      avatarIcon: 'rocket',
      bio: 'Building a cozy 2D Metroidvania in Godot.',
      xp: 1840,
      weeklyXp: 130,
      level: 16,
      streak: 12,
      longestStreak: 19,
      lastActiveDate: todayKey(),
      hearts: 5,
      maxHearts: 5,
      heartsUpdatedAt: now,
      gems: 240,
      activeLanguage: 'gdscript',
      league: 'Bronze',
      createdAt: now,
    },
    {
      id: 'seed_kyle',
      username: 'kyle_shaders',
      email: 'kyle@gamedev.academy',
      password: 'demo1234',
      displayName: 'Kyle Vance',
      avatarColor: '#1cb0f6',
      avatarIcon: 'cpu',
      bio: 'C# & MonoGame enthusiast.',
      xp: 920,
      weeklyXp: 95,
      level: 8,
      streak: 6,
      longestStreak: 9,
      lastActiveDate: todayKey(),
      hearts: 5,
      maxHearts: 5,
      heartsUpdatedAt: now,
      gems: 150,
      activeLanguage: 'csharp',
      league: 'Bronze',
      createdAt: now,
    },
    {
      id: 'seed_mika',
      username: 'mika_lua',
      email: 'mika@gamedev.academy',
      password: 'demo1234',
      displayName: 'Mika Sato',
      avatarColor: '#ff9600',
      avatarIcon: 'sparkles',
      bio: 'Making retro arcade games in Lua & LÖVE2D.',
      xp: 640,
      weeklyXp: 70,
      level: 6,
      streak: 4,
      longestStreak: 7,
      lastActiveDate: todayKey(),
      hearts: 5,
      maxHearts: 5,
      heartsUpdatedAt: now,
      gems: 120,
      activeLanguage: 'lua',
      league: 'Bronze',
      createdAt: now,
    },
    {
      id: 'seed_noah',
      username: 'noah_blocks',
      email: 'noah@gamedev.academy',
      password: 'demo1234',
      displayName: 'Noah Sterling',
      avatarColor: '#ffc800',
      avatarIcon: 'trophy',
      bio: 'Teaching 2D game physics with Python & Scratch.',
      xp: 2650,
      weeklyXp: 520,
      level: 23,
      streak: 21,
      longestStreak: 30,
      lastActiveDate: todayKey(),
      hearts: 5,
      maxHearts: 5,
      heartsUpdatedAt: now,
      gems: 320,
      activeLanguage: 'python',
      league: 'Gold',
      createdAt: now,
    },
  ];

  const projects: SavedProject[] = [
    {
      id: 'proj_starlight',
      userId: 'seed_aria',
      title: 'Starlight Collector (GDScript)',
      description: 'Move your CharacterBody2D hero with Arrow keys to collect glowing stars!',
      languageId: 'gdscript',
      canvasMode: 'freeform',
      code: `extends CharacterBody2D\n\n@export var speed: float = 240.0\n\nfunc _ready():\n    print("Starlight Collector Ready!")\n    spawn_coin(420, 180)\n    spawn_coin(200, 300)\n    spawn_coin(480, 310)\n\nfunc _physics_process(delta):\n    var dir = Vector2(0, 0)\n    if Input.is_action_pressed("ui_right"): dir.x += 1\n    if Input.is_action_pressed("ui_left"): dir.x -= 1\n    if Input.is_action_pressed("ui_down"): dir.y += 1\n    if Input.is_action_pressed("ui_up"): dir.y -= 1\n    velocity = dir * speed\n    move_and_slide()\n`,
      isPublic: true,
      likes: 42,
      createdAt: now,
      updatedAt: now,
      user: { username: 'pixel_aria', displayName: 'Aria Pixel', avatarColor: '#ce82ff', avatarIcon: 'rocket' },
    },
    {
      id: 'proj_neon_bounce',
      userId: 'seed_kyle',
      title: 'Neon Bounce Arena (JavaScript)',
      description: 'Classic bouncing neon orb with paddle control and score counter.',
      languageId: 'javascript',
      canvasMode: 'freeform',
      code: `const paddle = game.spawnRect({ x: 250, y: 350, w: 110, h: 16, color: '#1cb0f6', tag: 'paddle' });\nconst ball = game.spawnCircle({ x: 300, y: 120, r: 12, vx: 210, vy: 190, color: '#ffc800', tag: 'ball' });\n\ngame.onUpdate((dt) => {\n  if (game.isKeyDown('ArrowLeft')) paddle.x -= 340 * dt;\n  if (game.isKeyDown('ArrowRight')) paddle.x += 340 * dt;\n  ball.x += ball.vx * dt;\n  ball.y += ball.vy * dt;\n  if (ball.x < ball.r || ball.x > 600 - ball.r) ball.vx *= -1;\n  if (ball.y < ball.r) ball.vy *= -1;\n  if (ball.y > 400) { ball.y = 120; ball.vy = 190; }\n  if (game.collides(ball, paddle) && ball.vy > 0) {\n    ball.vy *= -1;\n    game.addScore(10);\n    game.burstParticles(ball.x, ball.y, '#58cc02');\n  }\n});\n`,
      isPublic: true,
      likes: 31,
      createdAt: now,
      updatedAt: now,
      user: { username: 'kyle_shaders', displayName: 'Kyle Vance', avatarColor: '#1cb0f6', avatarIcon: 'cpu' },
    },
  ];

  return { users, completions: [], dailyQuests: [], badges: [], projects, streakLogs: [] };
}

function loadDB(): StaticDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw) as StaticDB;
  } catch {
    // fallback to fresh DB
  }
  const db = createInitialDB();
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

function saveDB(db: StaticDB): void {
  localStorage.setItem(DB_KEY, JSON.stringify(db));
}

function stripPassword(u: StoredAccount): UserProfile {
  const { password: _p, ...profile } = u;
  return profile;
}

function ensureQuests(db: StaticDB, userId: string): DailyQuest[] {
  const dk = todayKey();
  const existing = db.dailyQuests.filter((q) => q.userId === userId && q.dateKey === dk);
  if (existing.length > 0) return existing;

  const fresh: Array<DailyQuest & { userId: string }> = [
    { id: `q_${userId}_${dk}_xp`, userId, dateKey: dk, questType: 'earn_xp', title: 'XP Sprint', description: 'Earn 60 XP from lessons or practice today.', target: 60, progress: 0, rewardXp: 30, rewardGems: 25, claimed: false },
    { id: `q_${userId}_${dk}_les`, userId, dateKey: dk, questType: 'complete_lessons', title: 'Game Loop Builder', description: 'Complete 2 interactive lessons today.', target: 2, progress: 0, rewardXp: 40, rewardGems: 35, claimed: false },
    { id: `q_${userId}_${dk}_perf`, userId, dateKey: dk, questType: 'perfect_lesson', title: 'Clean Compile', description: 'Complete 1 lesson with 90%+ accuracy.', target: 1, progress: 0, rewardXp: 35, rewardGems: 30, claimed: false },
  ];
  db.dailyQuests.push(...fresh);
  return fresh;
}

function evaluateBadges(db: StaticDB, user: StoredAccount): BadgeDef[] {
  const comps = db.completions.filter((c) => c.userId === user.id);
  const owned = new Set(db.badges.filter((b) => b.userId === user.id).map((b) => b.badgeId));
  const langs = new Set(comps.map((c) => c.languageId));
  const projCount = db.projects.filter((p) => p.userId === user.id).length;

  const checks: Record<string, boolean> = {
    'first-lesson': comps.length >= 1,
    'perfect-coder': comps.some((c) => c.bestScore >= 100),
    'streak-3': user.streak >= 3 || user.longestStreak >= 3,
    'streak-7': user.streak >= 7 || user.longestStreak >= 7,
    'polyglot-3': langs.size >= 3,
    'polyglot-8': langs.size >= 8,
    'xp-500': user.xp >= 500,
    'xp-2000': user.xp >= 2000,
    'sandbox-creator': projCount >= 1,
    'specialized-master': comps.some((c) => ['scratch', 'luau', 'gdscript'].includes(c.languageId)),
  };

  const newly: BadgeDef[] = [];
  for (const b of BADGE_CATALOG) {
    if (!owned.has(b.id) && checks[b.id]) {
      db.badges.push({ id: `ub_${Date.now()}_${b.id}`, userId: user.id, badgeId: b.id, unlockedAt: new Date().toISOString() });
      newly.push(b);
    }
  }
  return newly;
}

function buildSession(db: StaticDB, user: StoredAccount, token?: string): SessionResponse {
  const dailyQuests = ensureQuests(db, user.id);
  saveDB(db);
  return {
    token,
    user: stripPassword(user),
    completions: db.completions.filter((c) => c.userId === user.id),
    dailyQuests,
    badges: db.badges.filter((b) => b.userId === user.id),
    badgeCatalog: BADGE_CATALOG,
    streakLogs: db.streakLogs.filter((s) => s.userId === user.id).slice(-14),
  };
}

function getAuthedUser(db: StaticDB, token: string | null): StoredAccount {
  if (!token || !token.startsWith('local:')) throw new Error('Authentication required');
  const userId = token.slice('local:'.length);
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error('User not found');
  return user;
}

export const localStore = {
  register(body: { username: string; email: string; password: string; displayName?: string; activeLanguage?: string }): SessionResponse {
    const db = loadDB();
    const uname = body.username.trim().toLowerCase();
    const email = body.email.trim().toLowerCase();
    if (db.users.some((u) => u.username === uname || u.email === email)) {
      throw new Error('Username or email already exists');
    }
    const now = new Date().toISOString();
    const created: StoredAccount = {
      id: `usr_${Date.now()}`,
      username: uname,
      email,
      password: body.password,
      displayName: body.displayName?.trim() || body.username,
      avatarColor: '#58cc02',
      avatarIcon: 'gamepad',
      bio: 'Aspiring 2D Game Developer',
      xp: 0,
      weeklyXp: 0,
      level: 1,
      streak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      hearts: 5,
      maxHearts: 5,
      heartsUpdatedAt: now,
      gems: 150,
      activeLanguage: body.activeLanguage || 'python',
      league: 'Bronze',
      createdAt: now,
    };
    db.users.push(created);
    return buildSession(db, created, `local:${created.id}`);
  },

  login(body: { identifier: string; password: string }): SessionResponse {
    const db = loadDB();
    const id = body.identifier.trim().toLowerCase();
    const user = db.users.find((u) => u.username === id || u.email === id);
    if (!user || user.password !== body.password) {
      throw new Error('Invalid email/username or password');
    }
    return buildSession(db, user, `local:${user.id}`);
  },

  me(token: string | null): SessionResponse {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    return buildSession(db, user);
  },

  updateProfile(token: string | null, patch: Partial<UserProfile>) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    Object.assign(user, patch);
    saveDB(db);
    return { user: stripPassword(user) };
  },

  completeLesson(
    token: string | null,
    body: { languageId: string; unitId: string; lessonId: string; score: number; baseXp: number; comboBonus: number },
  ) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    const prev = db.completions.find((c) => c.userId === user.id && c.lessonId === body.lessonId);
    const perfectBonus = body.score >= 100 ? 15 : 0;
    const rawXp = body.baseXp + body.comboBonus + perfectBonus;
    const earnedXp = prev ? Math.max(10, Math.round(rawXp * 0.5)) : rawXp;
    const gemsEarned = prev ? 5 : body.score >= 100 ? 20 : 10;
    const stars = body.score >= 95 ? 3 : body.score >= 75 ? 2 : 1;

    if (prev) {
      prev.stars = Math.max(prev.stars, stars);
      prev.bestScore = Math.max(prev.bestScore, body.score);
      prev.xpEarned += earnedXp;
      prev.attempts += 1;
      prev.completedAt = new Date().toISOString();
    } else {
      db.completions.push({
        id: `cmp_${Date.now()}`,
        userId: user.id,
        languageId: body.languageId,
        unitId: body.unitId,
        lessonId: body.lessonId,
        stars,
        bestScore: body.score,
        xpEarned: earnedXp,
        attempts: 1,
        completedAt: new Date().toISOString(),
      });
    }

    const oldLevel = user.level;
    const tk = todayKey();
    if (user.lastActiveDate !== tk) {
      user.streak = user.lastActiveDate === yesterdayKey() ? user.streak + 1 : 1;
    }
    user.longestStreak = Math.max(user.longestStreak, user.streak);
    user.lastActiveDate = tk;
    user.xp += earnedXp;
    user.weeklyXp += earnedXp;
    user.level = computeLevel(user.xp);
    user.league = computeLeague(user.weeklyXp);
    user.gems += gemsEarned;
    user.activeLanguage = body.languageId;

    const log = db.streakLogs.find((s) => s.userId === user.id && s.dateKey === tk);
    if (log) {
      log.xpEarned += earnedXp;
      log.lessonsDone += 1;
    } else {
      db.streakLogs.push({ id: `sl_${Date.now()}`, userId: user.id, dateKey: tk, xpEarned: earnedXp, lessonsDone: 1 });
    }

    const quests = ensureQuests(db, user.id);
    for (const q of quests) {
      const delta = q.questType === 'earn_xp' ? earnedXp : q.questType === 'complete_lessons' ? 1 : body.score >= 90 ? 1 : 0;
      q.progress = Math.min(q.target, q.progress + delta);
    }

    const newlyUnlockedBadges = evaluateBadges(db, user);
    saveDB(db);
    return {
      earnedXp,
      gemsEarned,
      stars,
      leveledUp: user.level > oldLevel,
      newlyUnlockedBadges,
      user: stripPassword(user),
      completions: db.completions.filter((c) => c.userId === user.id),
      dailyQuests: quests,
      badges: db.badges.filter((b) => b.userId === user.id),
      streakLogs: db.streakLogs.filter((s) => s.userId === user.id).slice(-14),
    };
  },

  loseHeart(token: string | null) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    user.hearts = Math.max(0, user.hearts - 1);
    saveDB(db);
    return { user: stripPassword(user) };
  },

  practiceRefill(token: string | null) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    user.hearts = Math.min(user.maxHearts, user.hearts + 2);
    user.xp += 15;
    user.weeklyXp += 15;
    user.level = computeLevel(user.xp);
    user.league = computeLeague(user.weeklyXp);
    saveDB(db);
    return { user: stripPassword(user), bonusXp: 15 };
  },

  buyHeartRefill(token: string | null) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    if (user.hearts >= user.maxHearts) throw new Error('Hearts are already full');
    if (user.gems < 50) throw new Error('Need 50 gems to refill hearts');
    user.gems -= 50;
    user.hearts = user.maxHearts;
    saveDB(db);
    return { user: stripPassword(user) };
  },

  claimQuest(token: string | null, id: string) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    const quest = db.dailyQuests.find((q) => q.id === id && q.userId === user.id);
    if (!quest) throw new Error('Quest not found');
    if (quest.claimed) throw new Error('Already claimed');
    if (quest.progress < quest.target) throw new Error('Quest not complete');
    quest.claimed = true;
    user.xp += quest.rewardXp;
    user.weeklyXp += quest.rewardXp;
    user.level = computeLevel(user.xp);
    user.league = computeLeague(user.weeklyXp);
    user.gems += quest.rewardGems;
    const newlyUnlockedBadges = evaluateBadges(db, user);
    saveDB(db);
    return {
      user: stripPassword(user),
      dailyQuests: ensureQuests(db, user.id),
      newlyUnlockedBadges,
    };
  },

  getLeaderboard(token: string | null, scope: 'league' | 'global') {
    const db = loadDB();
    const me = getAuthedUser(db, token);
    const filtered = scope === 'league' ? db.users.filter((u) => u.league === me.league) : db.users;
    const sorted = [...filtered].sort((a, b) => b.weeklyXp - a.weeklyXp || b.xp - a.xp);
    const entries: LeaderboardEntry[] = sorted.map((u, idx) => ({
      rank: idx + 1,
      id: u.id,
      username: u.username,
      displayName: u.displayName,
      avatarColor: u.avatarColor,
      avatarIcon: u.avatarIcon,
      xp: u.xp,
      weeklyXp: u.weeklyXp,
      level: u.level,
      streak: u.streak,
      league: u.league,
      activeLanguage: u.activeLanguage,
      isCurrentUser: u.id === me.id,
    }));
    return { league: me.league, scope, entries };
  },

  getMyProjects(token: string | null) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    return { projects: db.projects.filter((p) => p.userId === user.id) };
  },

  getCommunityProjects() {
    const db = loadDB();
    return { projects: db.projects.filter((p) => p.isPublic).sort((a, b) => b.likes - a.likes) };
  },

  createProject(
    token: string | null,
    body: {
      title: string;
      description?: string;
      languageId: string;
      canvasMode: 'grid' | 'freeform';
      code: string;
      blocksJson?: string | null;
      sceneJson?: string | null;
      isPublic?: boolean;
    },
  ) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    const now = new Date().toISOString();
    const project: SavedProject = {
      id: `proj_${Date.now()}`,
      userId: user.id,
      title: body.title,
      description: body.description ?? '',
      languageId: body.languageId as LanguageId,
      canvasMode: body.canvasMode,
      code: body.code,
      blocksJson: body.blocksJson ?? null,
      sceneJson: body.sceneJson ?? null,
      isPublic: body.isPublic ?? true,
      likes: 0,
      createdAt: now,
      updatedAt: now,
      user: { username: user.username, displayName: user.displayName, avatarColor: user.avatarColor, avatarIcon: user.avatarIcon },
    };
    db.projects.unshift(project);
    const newlyUnlockedBadges = evaluateBadges(db, user);
    saveDB(db);
    return { project, newlyUnlockedBadges };
  },

  updateProject(token: string | null, id: string, patch: Partial<SavedProject>) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    const project = db.projects.find((p) => p.id === id && p.userId === user.id);
    if (!project) throw new Error('Project not found');
    Object.assign(project, patch, { updatedAt: new Date().toISOString() });
    saveDB(db);
    return { project };
  },

  deleteProject(token: string | null, id: string) {
    const db = loadDB();
    const user = getAuthedUser(db, token);
    db.projects = db.projects.filter((p) => !(p.id === id && p.userId === user.id));
    saveDB(db);
    return { ok: true };
  },

  likeProject(id: string) {
    const db = loadDB();
    const project = db.projects.find((p) => p.id === id);
    if (!project) throw new Error('Project not found');
    project.likes += 1;
    saveDB(db);
    return { project };
  },
};
