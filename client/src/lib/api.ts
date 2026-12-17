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

const TOKEN_KEY = 'gamedev_academy_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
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
  register: (body: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    activeLanguage?: string;
  }) => request<SessionResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { identifier: string; password: string }) =>
    request<SessionResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request<SessionResponse>('/auth/me'),

  updateProfile: (body: Partial<Pick<UserProfile, 'displayName' | 'avatarColor' | 'avatarIcon' | 'bio' | 'activeLanguage'>>) =>
    request<{ user: UserProfile }>('/auth/profile', { method: 'PATCH', body: JSON.stringify(body) }),

  completeLesson: (body: {
    languageId: string;
    unitId: string;
    lessonId: string;
    score: number;
    baseXp: number;
    comboBonus: number;
  }) =>
    request<{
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
    }>('/progress/complete-lesson', { method: 'POST', body: JSON.stringify(body) }),

  loseHeart: () => request<{ user: UserProfile }>('/progress/lose-heart', { method: 'POST' }),

  practiceRefill: () =>
    request<{ user: UserProfile; bonusXp: number }>('/progress/practice-refill', { method: 'POST' }),

  buyHeartRefill: () =>
    request<{ user: UserProfile }>('/progress/buy-refill', { method: 'POST' }),

  claimQuest: (id: string) =>
    request<{
      user: UserProfile;
      dailyQuests: DailyQuest[];
      newlyUnlockedBadges: BadgeDef[];
    }>(`/quests/${id}/claim`, { method: 'POST' }),

  getLeaderboard: (scope: 'league' | 'global' = 'league') =>
    request<{ league: string; scope: string; entries: LeaderboardEntry[] }>(
      `/leaderboard?scope=${scope}`,
    ),

  getMyProjects: () => request<{ projects: SavedProject[] }>('/projects'),

  getCommunityProjects: () => request<{ projects: SavedProject[] }>('/projects/community'),

  createProject: (body: {
    title: string;
    description?: string;
    languageId: string;
    canvasMode: 'grid' | 'freeform';
    code: string;
    blocksJson?: string | null;
    sceneJson?: string | null;
    isPublic?: boolean;
  }) =>
    request<{ project: SavedProject; newlyUnlockedBadges: BadgeDef[] }>('/projects', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateProject: (id: string, body: Partial<SavedProject>) =>
    request<{ project: SavedProject }>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteProject: (id: string) =>
    request<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' }),

  likeProject: (id: string) =>
    request<{ project: SavedProject }>(`/projects/${id}/like`, { method: 'POST' }),
};
