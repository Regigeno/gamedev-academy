import React, { useState } from 'react';
import { Award, Calendar, Flame, Save, Trophy, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getAllLessonsForLanguage, LANGUAGES } from '../curriculum';

const AVATAR_COLORS = ['#58cc02', '#1cb0f6', '#ce82ff', '#ff9600', '#ff4b4b', '#ffc800'];

export const ProfilePage: React.FC = () => {
  const { user, completions, badges, streakLogs, updateProfile } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor ?? '#58cc02');
  const [saved, setSaved] = useState(false);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({ displayName, bio, avatarColor });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const completedSet = new Set(completions.map((c) => c.lessonId));
  const streakMap = new Map(streakLogs.map((l) => [l.dateKey, l]));

  // Last 14 days calendar heatmap
  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date(Date.now() - (13 - idx) * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    return { key, label: key.slice(5), log: streakMap.get(key) };
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Identity + Stats + Heatmap */}
      <div className="lg:col-span-7 space-y-6">
        <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-6 flex flex-wrap items-center gap-5">
          <div
            className="w-20 h-20 rounded-3xl flex items-center justify-center text-3xl font-black text-slate-950 shrink-0"
            style={{ backgroundColor: user.avatarColor }}
          >
            {user.displayName.slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 min-w-[200px]">
            <h1 className="text-2xl font-black text-white">{user.displayName}</h1>
            <p className="text-xs font-mono text-slate-400">@{user.username}</p>
            <p className="text-sm text-slate-300 mt-1.5">{user.bio}</p>
          </div>
        </div>

        {/* Stat Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-studio-panel border-2 border-studio-border p-4">
            <Flame className="w-5 h-5 text-duo-orange mb-1" />
            <div className="text-xl font-black text-white">{user.streak}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Day Streak</div>
          </div>
          <div className="rounded-2xl bg-studio-panel border-2 border-studio-border p-4">
            <Zap className="w-5 h-5 text-duo-gold mb-1" />
            <div className="text-xl font-black text-white">{user.xp}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Total XP</div>
          </div>
          <div className="rounded-2xl bg-studio-panel border-2 border-studio-border p-4">
            <Trophy className="w-5 h-5 text-duo-blue mb-1" />
            <div className="text-xl font-black text-white">{user.league}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">League</div>
          </div>
          <div className="rounded-2xl bg-studio-panel border-2 border-studio-border p-4">
            <Award className="w-5 h-5 text-duo-purple mb-1" />
            <div className="text-xl font-black text-white">{badges.length}</div>
            <div className="text-[11px] font-bold text-slate-400 uppercase">Badges</div>
          </div>
        </div>

        {/* 14-Day Streak Heatmap */}
        <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-duo-green" />
            <h2 className="font-black text-base text-white">14-Day Coding Activity</h2>
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
            {last14Days.map((day) => {
              const active = (day.log?.xpEarned ?? 0) > 0;
              return (
                <div key={day.key} className="flex flex-col items-center gap-1">
                  <div
                    title={`${day.key}: ${day.log?.xpEarned ?? 0} XP`}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center text-[10px] font-mono font-bold ${
                      active
                        ? 'bg-duo-green border-duo-greenDark text-slate-950'
                        : 'bg-studio-bg border-studio-border text-slate-600'
                    }`}
                  >
                    {active ? day.log!.lessonsDone : '·'}
                  </div>
                  <span className="text-[9px] text-slate-500 font-mono">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Language Mastery Bars */}
        <div className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5">
          <h2 className="font-black text-base text-white mb-4">8-Language Mastery</h2>
          <div className="space-y-3">
            {LANGUAGES.map((lang) => {
              const total = getAllLessonsForLanguage(lang.id).length;
              const done = getAllLessonsForLanguage(lang.id).filter((l) =>
                completedSet.has(l.id),
              ).length;
              const pct = total ? Math.round((done / total) * 100) : 0;
              return (
                <div key={lang.id}>
                  <div className="flex justify-between text-xs font-bold mb-1">
                    <span className="text-white">{lang.name}</span>
                    <span className="text-slate-400">
                      {done}/{total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-studio-bg border border-studio-border overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: lang.accentColor }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Edit Profile */}
      <div className="lg:col-span-5">
        <form
          onSubmit={handleSave}
          className="rounded-3xl bg-studio-panel border-2 border-studio-border p-6 space-y-4"
        >
          <h2 className="text-lg font-black text-white">Customize Profile</h2>
          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-bold text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold uppercase text-slate-400 mb-2">
              Avatar Color
            </label>
            <div className="flex gap-2.5">
              {AVATAR_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAvatarColor(color)}
                  className={`w-9 h-9 rounded-xl transition ${
                    avatarColor === color ? 'ring-2 ring-white scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 duo-btn-green text-xs uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
          {saved && (
            <div className="text-center text-xs font-extrabold text-duo-green">Profile saved!</div>
          )}
        </form>
      </div>
    </div>
  );
};
