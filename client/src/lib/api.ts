import type {
  BadgeDef,
  DailyQuest,
  LeaderboardEntry,
  LessonCompletion,
  SavedProject,
  StreakLog,
  UserBadge,
  UserProfile,
} from '../types';
import { localStore } from './localStore';

const TOKEN_KEY = 'gamedev_academy_token';
const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '/api';

let staticMode = import.meta.env.VITE_STATIC_MODE === 'true';
let backendChecked = staticMode;

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function shouldUseStaticStore(): Promise<boolean> {
  if (staticMode) return true;
  if (backendChecked) return false;
  try {
    const res = await fetch(`${API_BASE}/health`, { method: 'GET' });
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      backendChecked = true;
      return false;
    }
  } catch {
    // No backend available — switch seamlessly to browser static store
  }
  staticMode = true;
  backendChecked = true;
  return true;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface SessionResponse {
  token?: string;
  user: UserProfile;
  completions: LessonCompletion[];
  dailyQuests: DailyQuest[];
  badges: UserBadge[];
  badgeCatalog: BadgeDef[];
  streakLogs: StreakLog[];
}

export const api = {
  register: async (body: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    activeLanguage?: string;
  }) => {
    if (await shouldUseStaticStore()) return localStore.register(body);
    return request<SessionResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) });
  },

  login: async (body: { identifier: string; password: string }) => {
    if (await shouldUseStaticStore()) return localStore.login(body);
    return request<SessionResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) });
  },

  me: async () => {
    if (await shouldUseStaticStore()) return localStore.me(getStoredToken());
    return request<SessionResponse>('/auth/me');
  },

  updateProfile: async (
    body: Partial<Pick<UserProfile, 'displayName' | 'avatarColor' | 'avatarIcon' | 'bio' | 'activeLanguage'>>,
  ) => {
    if (await shouldUseStaticStore()) return localStore.updateProfile(getStoredToken(), body);
    return request<{ user: UserProfile }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) });
  },

  completeLesson: async (body: {
    languageId: string;
    unitId: string;
    lessonId: string;
    score: number;
    baseXp: number;
    comboBonus: number;
  }) => {
    if (await shouldUseStaticStore()) return localStore.completeLesson(getStoredToken(), body);
    return request<{
      earnedXp: number;
      gemsEarned: number;
      stars: number;
      leveledUp: boolean;
      newlyUnlockedBadges: BadgeDef[];
      user: UserProfile;
      completions: LessonCompletion[];
      dailyQuests: DailyQuest[];
      badges: UserBadge[];
      streakLogs: StreakLog[];
    }>('/progress/complete-lesson', { method: 'POST', body: JSON.stringify(body) });
  },

  loseHeart: async () => {
    if (await shouldUseStaticStore()) return localStore.loseHeart(getStoredToken());
    return request<{ user: UserProfile }>('/progress/lose-heart', { method: 'POST' });
  },

  practiceRefill: async () => {
    if (await shouldUseStaticStore()) return localStore.practiceRefill(getStoredToken());
    return request<{ user: UserProfile; bonusXp: number }>('/progress/practice-refill', { method: 'POST' });
  },

  buyHeartRefill: async () => {
    if (await shouldUseStaticStore()) return localStore.buyHeartRefill(getStoredToken());
    return request<{ user: UserProfile }>('/progress/buy-refill', { method: 'POST' });
  },

  claimQuest: async (id: string) => {
    if (await shouldUseStaticStore()) return localStore.claimQuest(getStoredToken(), id);
    return request<{
      user: UserProfile;
      dailyQuests: DailyQuest[];
      newlyUnlockedBadges: BadgeDef[];
    }>(`/quests/${id}/claim`, { method: 'POST' });
  },

  getLeaderboard: async (scope: 'league' | 'global' = 'league') => {
    if (await shouldUseStaticStore()) return localStore.getLeaderboard(getStoredToken(), scope);
    return request<{ league: string; scope: string; entries: LeaderboardEntry[] }>(
      `/leaderboard?scope=${scope}`,
    );
  },

  getMyProjects: async () => {
    if (await shouldUseStaticStore()) return localStore.getMyProjects(getStoredToken());
    return request<{ projects: SavedProject[] }>('/projects');
  },

  getCommunityProjects: async () => {
    if (await shouldUseStaticStore()) return localStore.getCommunityProjects();
    return request<{ projects: SavedProject[] }>('/projects/community');
  },

  createProject: async (body: {
    title: string;
    description?: string;
    languageId: string;
    canvasMode: 'grid' | 'freeform';
    code: string;
    blocksJson?: string | null;
    sceneJson?: string | null;
    isPublic?: boolean;
  }) => {
    if (await shouldUseStaticStore()) return localStore.createProject(getStoredToken(), body);
    return request<{ project: SavedProject; newlyUnlockedBadges: BadgeDef[] }>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  updateProject: async (id: string, body: Partial<SavedProject>) => {
    if (await shouldUseStaticStore()) return localStore.updateProject(getStoredToken(), id, body);
    return request<{ project: SavedProject }>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  },

  deleteProject: async (id: string) => {
    if (await shouldUseStaticStore()) return localStore.deleteProject(getStoredToken(), id);
    return request<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' });
  },

  likeProject: async (id: string) => {
    if (await shouldUseStaticStore()) return localStore.likeProject(id);
    return request<{ project: SavedProject }>(`/projects/${id}/like`, { method: 'POST' });
  },
};
