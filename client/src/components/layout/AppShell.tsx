import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  ChevronDown,
  Code2,
  Flame,
  Gamepad2,
  Gem,
  Heart,
  LogOut,
  Target,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { LANGUAGE_MAP, LANGUAGES, PRACTICE_QUESTIONS } from '../../curriculum';
import type { LanguageId } from '../../types';

export type NavTab = 'learn' | 'sandbox' | 'quests' | 'leaderboard' | 'badges' | 'profile';

interface AppShellProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ activeTab, onTabChange, children }) => {
  const {
    user,
    activeLanguage,
    setActiveLanguage,
    logout,
    practiceRefill,
    buyHeartRefill,
    dailyQuests,
  } = useAuth();
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [heartModalOpen, setHeartModalOpen] = useState(false);
  const [practiceIdx, setPracticeIdx] = useState<number | null>(null);
  const [practiceFeedback, setPracticeFeedback] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  if (!user) return null;

  const currentLang = LANGUAGE_MAP[activeLanguage] ?? LANGUAGES[0];
  const claimableQuests = dailyQuests.filter((q) => !q.claimed && q.progress >= q.target).length;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'learn', label: 'Learn', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'sandbox', label: '2D Sandbox', icon: <Code2 className="w-5 h-5" /> },
    { id: 'quests', label: 'Quests', icon: <Target className="w-5 h-5" />, badge: claimableQuests },
    { id: 'leaderboard', label: 'Leagues', icon: <Trophy className="w-5 h-5" /> },
    { id: 'badges', label: 'Badges', icon: <Award className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
  ];

  const handleSelectLanguage = async (id: LanguageId) => {
    setLangMenuOpen(false);
    await setActiveLanguage(id);
  };

  const handleBuyRefill = async () => {
    setModalError(null);
    try {
      await buyHeartRefill();
      setHeartModalOpen(false);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to refill');
    }
  };

  const handlePracticeAnswer = async (choiceIdx: number) => {
    if (practiceIdx === null) return;
    const q = PRACTICE_QUESTIONS[practiceIdx];
    if (choiceIdx === q.correctIndex) {
      const xp = await practiceRefill();
      setPracticeFeedback(`Correct! Restored +2 Hearts and earned +${xp} XP!`);
      setTimeout(() => {
        setPracticeIdx(null);
        setPracticeFeedback(null);
        setHeartModalOpen(false);
      }, 1100);
    } else {
      setPracticeFeedback('Not quite — try another answer!');
    }
  };

  return (
    <div className="min-h-screen bg-studio-bg flex flex-col md:flex-row">
      {/* Left Duolingo-Style Sidebar */}
      <aside className="md:w-64 shrink-0 bg-studio-panel border-b md:border-b-0 md:border-r-2 border-studio-border flex flex-col justify-between p-4">
        <div>
          <button
            type="button"
            onClick={() => onTabChange('learn')}
            className="flex items-center gap-2.5 px-3 py-2 mb-5 w-full text-left"
          >
            <div className="w-10 h-10 rounded-2xl bg-duo-green/20 border-2 border-duo-green flex items-center justify-center">
              <Gamepad2 className="w-6 h-6 text-duo-green" />
            </div>
            <div>
              <div className="font-black text-lg leading-none text-white">GameDev</div>
              <div className="text-[11px] font-extrabold tracking-widest uppercase text-duo-green">
                Academy
              </div>
            </div>
          </button>

          <nav className="flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-extrabold text-sm uppercase tracking-wider transition shrink-0 ${
                    active
                      ? 'bg-duo-blue/15 text-duo-blue border-2 border-duo-blue/50'
                      : 'text-slate-300 hover:bg-studio-hover border-2 border-transparent'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.badge ? (
                    <span className="ml-auto px-2 py-0.5 rounded-full bg-duo-gold text-slate-950 text-[10px] font-black">
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden md:flex flex-col gap-2 pt-4 border-t border-studio-border">
          <div className="flex items-center gap-3 px-3 py-2 rounded-2xl bg-studio-card border border-studio-border">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-slate-950"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-extrabold text-white truncate">{user.displayName}</div>
              <div className="text-[11px] font-bold text-duo-gold">
                Lvl {user.level} • {user.xp} XP
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-duo-red hover:bg-duo-red/10 transition"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Gamified Status Bar */}
        <header className="sticky top-0 z-30 bg-studio-bg/95 backdrop-blur border-b-2 border-studio-border px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          {/* Language Switcher Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-studio-panel hover:bg-studio-hover border-2 border-studio-border transition"
            >
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: currentLang.accentColor }}
              />
              <span className="font-extrabold text-sm text-white">{currentLang.name}</span>
              <span className="hidden sm:inline text-[11px] font-bold px-2 py-0.5 rounded-lg bg-studio-card text-slate-300">
                {currentLang.badgeText}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {langMenuOpen && (
              <div className="absolute left-0 mt-2 w-80 rounded-2xl bg-studio-panel border-2 border-studio-border shadow-2xl p-3 z-50">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 mb-1.5">
                  Core Game Languages
                </div>
                <div className="space-y-1 mb-3">
                  {LANGUAGES.filter((l) => l.category === 'core').map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => handleSelectLanguage(l.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition ${
                        l.id === activeLanguage
                          ? 'bg-duo-blue/20 text-white border border-duo-blue/50'
                          : 'hover:bg-studio-hover text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: l.accentColor }}
                        />
                        <span className="font-extrabold text-sm">{l.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">{l.engineInspiration}</span>
                    </button>
                  ))}
                </div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-duo-purple px-2 mb-1.5">
                  Specialized 2D Environments
                </div>
                <div className="space-y-1">
                  {LANGUAGES.filter((l) => l.category === 'specialized').map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => handleSelectLanguage(l.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left transition ${
                        l.id === activeLanguage
                          ? 'bg-duo-purple/20 text-white border border-duo-purple/50'
                          : 'hover:bg-studio-hover text-slate-200'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: l.accentColor }}
                        />
                        <span className="font-extrabold text-sm">{l.name}</span>
                      </div>
                      <span className="text-[11px] text-slate-400">{l.badgeText}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Counters: Streak, Gems, Hearts, Level */}
          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-1.5 font-extrabold text-sm text-duo-orange" title="Daily Streak">
              <Flame className="w-5 h-5 fill-duo-orange" />
              <span>{user.streak}</span>
            </div>

            <div className="flex items-center gap-1.5 font-extrabold text-sm text-duo-blue" title="Gems">
              <Gem className="w-5 h-5 fill-duo-blue/30" />
              <span>{user.gems}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setHeartModalOpen(true);
                setModalError(null);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-duo-red/10 hover:bg-duo-red/20 border border-duo-red/30 font-extrabold text-sm text-duo-red transition"
              title="Hearts (Click to Practice or Refill)"
            >
              <Heart className="w-4 h-4 fill-duo-red" />
              <span>
                {user.hearts}/{user.maxHearts}
              </span>
            </button>

            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-duo-gold/15 border border-duo-gold/30 text-duo-gold font-extrabold text-xs">
              LVL {user.level} • {user.xp} XP
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      {/* Hearts / Practice Refill Modal */}
      {heartModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-studio-panel border-2 border-studio-border p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Heart className="w-6 h-6 text-duo-red fill-duo-red" />
                <h2 className="text-lg font-black text-white">
                  Hearts ({user.hearts}/{user.maxHearts})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHeartModalOpen(false);
                  setPracticeIdx(null);
                }}
                className="p-1.5 rounded-xl hover:bg-studio-hover text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {practiceIdx === null ? (
              <div className="space-y-4">
                <p className="text-sm text-slate-300">
                  Hearts regenerate automatically every 30 minutes, or you can answer a quick
                  game-dev trivia question to earn +2 Hearts and +15 XP right away!
                </p>
                {modalError && (
                  <div className="p-2.5 rounded-xl bg-duo-red/15 text-duo-red text-xs font-bold">
                    {modalError}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPracticeIdx(Math.floor(Math.random() * PRACTICE_QUESTIONS.length));
                    setPracticeFeedback(null);
                  }}
                  className="w-full py-3 duo-btn-green text-sm"
                >
                  Practice to Earn +2 Hearts (Free)
                </button>
                <button
                  type="button"
                  onClick={handleBuyRefill}
                  disabled={user.hearts >= user.maxHearts}
                  className="w-full py-3 duo-btn-blue text-sm disabled:opacity-40"
                >
                  Full Refill for 50 Gems
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase text-duo-green">
                  Quick Heart Practice
                </div>
                <p className="text-sm font-bold text-white">
                  {PRACTICE_QUESTIONS[practiceIdx].question}
                </p>
                <div className="space-y-2">
                  {PRACTICE_QUESTIONS[practiceIdx].options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handlePracticeAnswer(idx)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl bg-studio-card hover:bg-studio-hover border-2 border-studio-border text-sm font-semibold text-slate-100"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                {practiceFeedback && (
                  <div className="p-2.5 rounded-xl bg-duo-green/15 text-duo-green text-xs font-extrabold">
                    {practiceFeedback}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
