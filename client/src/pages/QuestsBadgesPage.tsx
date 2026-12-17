import React, { useState } from 'react';
import { Award, CheckCircle2, Gem, Lock, Sparkles, Target } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface QuestsBadgesPageProps {
  section: 'quests' | 'badges';
}

const TIER_STYLES = {
  bronze: 'border-amber-600/60 bg-amber-950/20 text-amber-400',
  silver: 'border-slate-400/60 bg-slate-800/40 text-slate-200',
  gold: 'border-duo-gold/70 bg-duo-gold/10 text-duo-gold',
  diamond: 'border-duo-blue/70 bg-duo-blue/15 text-duo-blue',
};

export const QuestsBadgesPage: React.FC<QuestsBadgesPageProps> = ({ section }) => {
  const { dailyQuests, badges, badgeCatalog, claimQuest } = useAuth();
  const [notice, setNotice] = useState<string | null>(null);
  const ownedIds = new Set(badges.map((b) => b.badgeId));

  const handleClaim = async (id: string) => {
    try {
      await claimQuest(id);
      setNotice('Quest reward claimed! XP and Gems added to your profile.');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Unable to claim quest');
    }
  };

  if (section === 'quests') {
    return (
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-2.5">
            <Target className="w-8 h-8 text-duo-green" /> Daily Quests
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Complete daily coding goals to earn bonus XP and Gems. Quests refresh every day.
          </p>
        </div>

        {notice && (
          <div className="p-3.5 rounded-2xl bg-duo-green/15 border border-duo-green/40 text-duo-green text-sm font-extrabold">
            {notice}
          </div>
        )}

        <div className="space-y-4">
          {dailyQuests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
            const ready = q.progress >= q.target && !q.claimed;
            return (
              <div
                key={q.id}
                className="rounded-3xl bg-studio-panel border-2 border-studio-border p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-[220px]">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-black text-white">{q.title}</h2>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-duo-gold/15 text-duo-gold">
                      +{q.rewardXp} XP
                    </span>
                    <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-duo-blue/15 text-duo-blue flex items-center gap-1">
                      <Gem className="w-3 h-3" /> +{q.rewardGems}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{q.description}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1 h-3 rounded-full bg-studio-bg border border-studio-border overflow-hidden">
                      <div
                        className="h-full bg-duo-gold rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono font-extrabold text-slate-200">
                      {q.progress}/{q.target}
                    </span>
                  </div>
                </div>

                {q.claimed ? (
                  <div className="flex items-center gap-1.5 text-duo-green font-extrabold text-xs uppercase px-4 py-2.5 rounded-2xl bg-duo-green/10 border border-duo-green/30">
                    <CheckCircle2 className="w-4 h-4" /> Claimed
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => handleClaim(q.id)}
                    className="px-5 py-2.5 duo-btn-gold text-xs uppercase tracking-wider disabled:opacity-35"
                  >
                    Claim Reward
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-white flex items-center gap-2.5">
          <Award className="w-8 h-8 text-duo-gold" /> Achievement Badges
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Unlocked {badges.length} of {badgeCatalog.length} game-dev milestones.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {badgeCatalog.map((b) => {
          const unlocked = ownedIds.has(b.id);
          return (
            <div
              key={b.id}
              className={`rounded-3xl border-2 p-5 transition ${
                unlocked ? TIER_STYLES[b.tier] : 'border-studio-border bg-studio-panel opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-11 h-11 rounded-2xl bg-black/25 flex items-center justify-center">
                  {unlocked ? <Sparkles className="w-6 h-6" /> : <Lock className="w-5 h-5 text-slate-500" />}
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-black/25">
                  {b.tier}
                </span>
              </div>
              <h3 className="font-black text-base text-white">{b.title}</h3>
              <p className="text-xs text-slate-300 mt-1">{b.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
