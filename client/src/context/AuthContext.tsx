import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken, type SessionResponse } from '../lib/api';
import type {
  BadgeDef,
  DailyQuest,
  LanguageId,
  LessonCompletion,
  StreakLog,
  UserBadge,
  UserProfile,
} from '../types';

interface AuthContextValue {
  loading: boolean;
  user: UserProfile | null;
  completions: LessonCompletion[];
  dailyQuests: DailyQuest[];
  badges: UserBadge[];
  badgeCatalog: BadgeDef[];
  streakLogs: StreakLog[];
  activeLanguage: LanguageId;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    activeLanguage?: LanguageId;
  }) => Promise<void>;
  logout: () => void;
  refreshSession: () => Promise<void>;
  setActiveLanguage: (lang: LanguageId) => Promise<void>;
  completeLesson: (payload: {
    languageId: LanguageId;
    unitId: string;
    lessonId: string;
    score: number;
    baseXp: number;
    comboBonus: number;
  }) => Promise<{
    earnedXp: number;
    gemsEarned: number;
    stars: number;
    leveledUp: boolean;
    newlyUnlockedBadges: BadgeDef[];
  }>;
  loseHeart: () => Promise<void>;
  practiceRefill: () => Promise<number>;
  buyHeartRefill: () => Promise<void>;
  claimQuest: (id: string) => Promise<BadgeDef[]>;
  updateProfile: (
    patch: Partial<Pick<UserProfile, 'displayName' | 'avatarColor' | 'avatarIcon' | 'bio'>>,
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [completions, setCompletions] = useState<LessonCompletion[]>([]);
  const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>([]);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [badgeCatalog, setBadgeCatalog] = useState<BadgeDef[]>([]);
  const [streakLogs, setStreakLogs] = useState<StreakLog[]>([]);

  const applySession = useCallback((res: SessionResponse) => {
    if (res.token) setStoredToken(res.token);
    setUser(res.user);
    setCompletions(res.completions);
    setDailyQuests(res.dailyQuests);
    setBadges(res.badges);
    setBadgeCatalog(res.badgeCatalog);
    setStreakLogs(res.streakLogs);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!getStoredToken()) {
      setLoading(false);
      return;
    }
    try {
      const res = await api.me();
      applySession(res);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (identifier: string, password: string) => {
    const res = await api.login({ identifier, password });
    applySession(res);
  };

  const register = async (data: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    activeLanguage?: LanguageId;
  }) => {
    const res = await api.register(data);
    applySession(res);
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setCompletions([]);
    setDailyQuests([]);
    setBadges([]);
    setStreakLogs([]);
  };

  const setActiveLanguage = async (lang: LanguageId) => {
    if (!user) return;
    setUser({ ...user, activeLanguage: lang });
    try {
      const { user: updated } = await api.updateProfile({ activeLanguage: lang });
      setUser(updated);
    } catch {
      // keep optimistic update
    }
  };

  const completeLesson: AuthContextValue['completeLesson'] = async (payload) => {
    const res = await api.completeLesson(payload);
    setUser(res.user);
    setCompletions(res.completions);
    setDailyQuests(res.dailyQuests);
    setBadges(res.badges);
    setStreakLogs(res.streakLogs);
    return {
      earnedXp: res.earnedXp,
      gemsEarned: res.gemsEarned,
      stars: res.stars,
      leveledUp: res.leveledUp,
      newlyUnlockedBadges: res.newlyUnlockedBadges,
    };
  };

  const loseHeart = async () => {
    const { user: updated } = await api.loseHeart();
    setUser(updated);
  };

  const practiceRefill = async () => {
    const res = await api.practiceRefill();
    setUser(res.user);
    return res.bonusXp;
  };

  const buyHeartRefill = async () => {
    const { user: updated } = await api.buyHeartRefill();
    setUser(updated);
  };

  const claimQuest = async (id: string) => {
    const res = await api.claimQuest(id);
    setUser(res.user);
    setDailyQuests(res.dailyQuests);
    return res.newlyUnlockedBadges;
  };

  const updateProfile: AuthContextValue['updateProfile'] = async (patch) => {
    const { user: updated } = await api.updateProfile(patch);
    setUser(updated);
  };

  const activeLanguage = (user?.activeLanguage as LanguageId) || 'python';

  return (
    <AuthContext.Provider
      value={{
        loading,
        user,
        completions,
        dailyQuests,
        badges,
        badgeCatalog,
        streakLogs,
        activeLanguage,
        login,
        register,
        logout,
        refreshSession,
        setActiveLanguage,
        completeLesson,
        loseHeart,
        practiceRefill,
        buyHeartRefill,
        claimQuest,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
