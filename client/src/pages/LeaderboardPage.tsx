import React, { useEffect, useState } from 'react';
import { Flame, Medal, Trophy } from 'lucide-react';
import { api } from '../lib/api';
import type { LeaderboardEntry } from '../types';

const LEAGUES = ['Bronze', 'Silver', 'Gold', 'Sapphire', 'Diamond'];

export const LeaderboardPage: React.FC = () => {
  const [scope, setScope] = useState<'league' | 'global'>('league');
  const [league, setLeague] = useState('Bronze');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getLeaderboard(scope)
      .then((res) => {
        setLeague(res.league);
        setEntries(res.entries);
      })
      .finally(() => setLoading(false));
  }, [scope]);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white flex items-center gap-2.5">
            <Trophy className="w-8 h-8 text-duo-gold" /> {scope === 'league' ? `${league} League` : 'Global Rankings'}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Earn Weekly XP from lessons and quests to climb through all 5 GameDev Leagues.
          </p>
        </div>

        <div className="flex gap-1 p-1 rounded-2xl bg-studio-panel border border-studio-border">
          {(['league', 'global'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setScope(s)}
              className={`px-4 py-1.5 rounded-xl text-xs font-extrabold uppercase ${
                scope === s ? 'bg-duo-blue text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              {s === 'league' ? 'My League' : 'Global'}
            </button>
          ))}
        </div>
      </div>

      {/* League Tier Ribbon */}
      <div className="grid grid-cols-5 gap-2">
        {LEAGUES.map((tier) => (
          <div
            key={tier}
            className={`text-center py-2.5 rounded-2xl border-2 text-xs font-black uppercase ${
              tier === league
                ? 'border-duo-gold bg-duo-gold/15 text-duo-gold'
                : 'border-studio-border bg-studio-panel text-slate-500'
            }`}
          >
            {tier}
          </div>
        ))}
      </div>

      {/* Standings List */}
      <div className="rounded-3xl bg-studio-panel border-2 border-studio-border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Loading leaderboard...</div>
        ) : (
          <div className="divide-y divide-studio-border">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className={`flex items-center gap-4 px-5 py-3.5 transition ${
                  entry.isCurrentUser ? 'bg-duo-blue/15' : 'hover:bg-studio-hover/60'
                }`}
              >
                <div className="w-8 text-center font-black text-base">
                  {entry.rank <= 3 ? (
                    <Medal
                      className={`w-6 h-6 mx-auto ${
                        entry.rank === 1
                          ? 'text-duo-gold'
                          : entry.rank === 2
                            ? 'text-slate-300'
                            : 'text-amber-600'
                      }`}
                    />
                  ) : (
                    <span className="text-slate-400">{entry.rank}</span>
                  )}
                </div>

                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-slate-950 shrink-0"
                  style={{ backgroundColor: entry.avatarColor }}
                >
                  {entry.displayName.slice(0, 1).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-white truncate">
                      {entry.displayName}
                    </span>
                    {entry.isCurrentUser && (
                      <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-duo-blue text-slate-950">
                        You
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400">
                    Lvl {entry.level} • {entry.league} • {entry.activeLanguage.toUpperCase()}
                  </div>
                </div>

                <div className="hidden sm:flex items-center gap-1 text-xs font-extrabold text-duo-orange">
                  <Flame className="w-4 h-4 fill-duo-orange" /> {entry.streak}
                </div>

                <div className="text-right font-mono font-black text-sm text-duo-gold min-w-[82px]">
                  {entry.weeklyXp} XP
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
