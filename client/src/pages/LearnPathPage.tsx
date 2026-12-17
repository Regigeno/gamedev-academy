import React from 'react';
import { Check, Crown, Play, Sparkles, Star, Target, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAllLessonsForLanguage, getUnitsForLanguage, LANGUAGE_MAP } from '../curriculum';
import type { Lesson } from '../types';
import type { NavTab } from '../components/layout/AppShell';

interface LearnPathPageProps {
  onStartLesson: (lesson: Lesson) => void;
  onNavigate: (tab: NavTab) => void;
}

const WINDING_OFFSETS = [0, -56, -84, -42, 0, 56, 84, 42];

export const LearnPathPage: React.FC<LearnPathPageProps> = ({ onStartLesson, onNavigate }) => {
  const { user, activeLanguage, completions, dailyQuests } = useAuth();
  if (!user) return null;

  const langMeta = LANGUAGE_MAP[activeLanguage];
  const units = getUnitsForLanguage(activeLanguage);
  const allLessons = getAllLessonsForLanguage(activeLanguage);

  const completionMap = new Map(completions.map((c) => [c.lessonId, c]));
  const completedCount = allLessons.filter((l) => completionMap.has(l.id)).length;
  const nextLessonId = allLessons.find((l) => !completionMap.has(l.id))?.id ?? allLessons[0]?.id;

  let globalNodeIdx = 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Center Winding Skill Path */}
      <div className="lg:col-span-8 space-y-8">
        {/* Track Header Banner */}
        <div
          className="rounded-3xl p-6 border-2 border-studio-border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${langMeta.accentColor}26 0%, #131f24 70%)`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/10 text-white">
                  {langMeta.category === 'specialized' ? 'Specialized 2D Environment' : 'Core Language Track'}
                </span>
                <span className="text-xs font-bold text-slate-300">{langMeta.engineInspiration}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white">{langMeta.name} for Game Devs</h1>
              <p className="text-sm text-slate-300 mt-1 max-w-xl">{langMeta.tagline}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-black text-duo-green">
                {completedCount}/{allLessons.length}
              </div>
              <div className="text-xs font-bold uppercase text-slate-400">Lessons Mastered</div>
            </div>
          </div>

          <div className="mt-4 h-3 rounded-full bg-studio-bg overflow-hidden border border-studio-border">
            <div
              className="h-full bg-duo-green transition-all duration-500 rounded-full"
              style={{
                width: `${allLessons.length ? Math.round((completedCount / allLessons.length) * 100) : 0}%`,
              }}
            />
          </div>
        </div>

        {/* Units & Winding Nodes */}
        {units.map((unit) => {
          const unitCompleted = unit.lessons.filter((l) => completionMap.has(l.id)).length;
          return (
            <section key={unit.id} className="space-y-6">
              {/* Unit Header Card */}
              <div
                className="rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b-4"
                style={{
                  backgroundColor: `${unit.color}22`,
                  borderColor: unit.color,
                }}
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="text-[11px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md text-slate-950"
                      style={{ backgroundColor: unit.color }}
                    >
                      {unit.tier}
                    </span>
                    <span className="text-xs font-bold text-slate-300">
                      {unitCompleted}/{unit.lessons.length} complete
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white mt-1">{unit.title}</h2>
                  <p className="text-xs sm:text-sm text-slate-300">{unit.description}</p>
                </div>
              </div>

              {/* Winding Path Nodes */}
              <div className="flex flex-col items-center gap-7 py-3">
                {unit.lessons.map((lesson) => {
                  const comp = completionMap.get(lesson.id);
                  const isCurrent = lesson.id === nextLessonId;
                  const offset = WINDING_OFFSETS[globalNodeIdx % WINDING_OFFSETS.length];
                  globalNodeIdx += 1;

                  return (
                    <div
                      key={lesson.id}
                      style={{ transform: `translateX(${offset}px)` }}
                      className="flex flex-col items-center relative group"
                    >
                      {isCurrent && (
                        <div className="mb-2 px-3 py-1 rounded-xl bg-white text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg animate-bounce">
                          START
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onStartLesson(lesson)}
                        className={`relative w-20 h-20 rounded-full flex items-center justify-center border-b-[6px] transition active:translate-y-1 ${
                          comp
                            ? 'bg-duo-gold border-duo-goldDark text-slate-950 hover:brightness-110'
                            : isCurrent
                              ? 'bg-duo-green border-duo-greenDark text-slate-950 ring-4 ring-duo-green/30 hover:brightness-110'
                              : 'bg-studio-card border-studio-border text-slate-200 hover:bg-studio-hover hover:border-duo-blue'
                        }`}
                      >
                        {lesson.isMilestone ? (
                          <Crown className="w-8 h-8" />
                        ) : comp ? (
                          <Check className="w-9 h-9 stroke-[3]" />
                        ) : (
                          <Play className="w-8 h-8 fill-current ml-0.5" />
                        )}

                        {comp && (
                          <div className="absolute -bottom-2 flex gap-0.5 bg-studio-bg px-1.5 py-0.5 rounded-full border border-studio-border">
                            {[1, 2, 3].map((s) => (
                              <Star
                                key={s}
                                className={`w-3 h-3 ${
                                  s <= comp.stars
                                    ? 'text-duo-gold fill-duo-gold'
                                    : 'text-slate-600'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </button>

                      <div className="mt-3 text-center max-w-[220px]">
                        <div className="text-sm font-extrabold text-white leading-tight">
                          {lesson.title}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          +{lesson.xpReward} XP • {lesson.canvasMode === 'grid' ? 'Grid World' : '60fps 2D Canvas'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Right Gamification Sidebar */}
      <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
        {/* League Card */}
        <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5 text-duo-gold" />
              <h3 className="font-black text-base text-white">{user.league} League</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard')}
              className="text-xs font-extrabold uppercase text-duo-blue hover:underline"
            >
              View League
            </button>
          </div>
          <p className="text-xs text-slate-300 mb-3">
            You have earned <strong className="text-duo-gold">{user.weeklyXp} XP</strong> this week.
            Finish lessons to climb into the promotion zone!
          </p>
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
            <Sparkles className="w-4 h-4 text-duo-purple" />
            Next tier unlocks automatically as your Weekly XP grows.
          </div>
        </div>

        {/* Daily Quests Card */}
        <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-duo-green" />
              <h3 className="font-black text-base text-white">Daily Quests</h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quests')}
              className="text-xs font-extrabold uppercase text-duo-blue hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-3.5">
            {dailyQuests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
              return (
                <div key={q.id}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-slate-200">{q.title}</span>
                    <span className="text-duo-gold">
                      {q.progress}/{q.target}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-studio-bg overflow-hidden border border-studio-border">
                    <div
                      className={`h-full rounded-full transition-all ${
                        q.claimed ? 'bg-slate-500' : 'bg-duo-gold'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sandbox Callout */}
        <div className="rounded-3xl bg-gradient-to-br from-duo-purple/20 to-studio-panel border-2 border-duo-purple/40 p-5">
          <h3 className="font-black text-base text-white mb-1">Build Your Own 2D Game</h3>
          <p className="text-xs text-slate-300 mb-4">
            Experiment freely in Python, JS, HTML5, C#, Lua, Scratch, Luau, or GDScript and publish
            to the community showcase.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('sandbox')}
            className="w-full py-2.5 duo-btn-blue text-xs uppercase tracking-wider"
          >
            Open 2D Game Sandbox
          </button>
        </div>
      </aside>
    </div>
  );
};
