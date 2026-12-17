import React, { useState } from 'react';
import { Code2, Flame, Gamepad2, Layers, Sparkles, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LANGUAGES } from '../curriculum';
import type { LanguageId } from '../types';

export const AuthPage: React.FC = () => {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [selectedLang, setSelectedLang] = useState<LanguageId>('python');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await register({
          username,
          email,
          password,
          displayName: displayName || username,
          activeLanguage: selectedLang,
        });
      } else {
        await login(identifier, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await login('pixel_aria', 'demo1234');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-studio-bg flex flex-col lg:flex-row">
      {/* Left Hero Showcase */}
      <div className="lg:w-1/2 p-8 lg:p-14 flex flex-col justify-between bg-gradient-to-br from-[#101c24] via-studio-bg to-[#111b2c] border-b lg:border-b-0 lg:border-r border-studio-border">
        <div>
          <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-duo-green/15 border border-duo-green/30 mb-8">
            <Gamepad2 className="w-6 h-6 text-duo-green" />
            <span className="font-black text-lg tracking-tight text-white">GameDev Academy</span>
          </div>

          <h1 className="text-4xl lg:text-5xl font-black leading-tight text-white mb-5">
            Learn to code <span className="text-duo-green">2D video games</span> from zero to indie dev.
          </h1>
          <p className="text-slate-300 text-lg leading-relaxed mb-8 max-w-xl">
            Bite-sized interactive lessons, live 2D game previews, specialized Scratch, Roblox Luau,
            and Godot GDScript workspaces, daily quests, streaks, and leagues—all right in your browser.
          </p>

          {/* 8 Language Pills */}
          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
              8 Interactive Game-Dev Tracks Included
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LANGUAGES.map((lang) => (
                <div
                  key={lang.id}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl bg-studio-panel border border-studio-border"
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: lang.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-white truncate">{lang.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{lang.badgeText}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 pt-6 border-t border-studio-border/70">
          <div className="flex items-center gap-2.5">
            <Flame className="w-5 h-5 text-duo-orange shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-white">Daily Streaks</div>
              <div className="text-xs text-slate-400">XP, hearts & quests</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Layers className="w-5 h-5 text-duo-blue shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-white">Dual 2D Engine</div>
              <div className="text-xs text-slate-400">Grid & 60fps Canvas</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-duo-gold shrink-0" />
            <div>
              <div className="text-sm font-extrabold text-white">Weekly Leagues</div>
              <div className="text-xs text-slate-400">Climb to Diamond</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Auth Form */}
      <div className="lg:w-1/2 p-8 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-md bg-studio-panel border-2 border-studio-border rounded-3xl p-7 shadow-xl">
          <div className="flex gap-2 p-1 rounded-2xl bg-studio-bg border border-studio-border mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-extrabold transition ${
                mode === 'register'
                  ? 'bg-duo-blue text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 py-2.5 rounded-xl text-sm font-extrabold transition ${
                mode === 'login' ? 'bg-duo-blue text-slate-950' : 'text-slate-400 hover:text-white'
              }`}
            >
              Log In
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="indie_hero"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Dev"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                    Password (min 6 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1.5">
                    Pick Your First Language Track
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => setSelectedLang(lang.id)}
                        className={`py-2 px-1.5 rounded-xl border-2 text-xs font-extrabold transition ${
                          selectedLang === lang.id
                            ? 'border-duo-green bg-duo-green/15 text-white'
                            : 'border-studio-border bg-studio-bg text-slate-400 hover:text-white'
                        }`}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                    Username or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="pixel_aria"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold uppercase text-slate-400 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-studio-bg border-2 border-studio-border focus:border-duo-blue outline-none text-sm font-semibold"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-duo-red/15 border border-duo-red/40 text-duo-red text-xs font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 duo-btn-green text-sm uppercase tracking-wider disabled:opacity-60"
            >
              {submitting
                ? 'Loading...'
                : mode === 'register'
                  ? 'Start Coding Games Free'
                  : 'Continue Learning'}
            </button>
          </form>

          <div className="mt-5 pt-5 border-t border-studio-border">
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={submitting}
              className="w-full py-2.5 duo-btn-card flex items-center justify-center gap-2 text-xs"
            >
              <Sparkles className="w-4 h-4 text-duo-gold" />
              Instant Demo Account (Aria Pixel)
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500 flex items-center justify-center gap-1">
              <Code2 className="w-3.5 h-3.5" /> Progress, XP, badges & sandbox games saved to your account
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
