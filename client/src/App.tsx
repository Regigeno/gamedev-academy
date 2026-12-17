import React, { useState } from 'react';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { LearnPathPage } from './pages/LearnPathPage';
import { LessonPlayerPage } from './pages/LessonPlayerPage';
import { ProfilePage } from './pages/ProfilePage';
import { QuestsBadgesPage } from './pages/QuestsBadgesPage';
import { SandboxPage } from './pages/SandboxPage';
import type { Lesson } from './types';

const InnerApp: React.FC = () => {
  const { loading, user } = useAuth();
  const [activeTab, setActiveTab] = useState<NavTab>('learn');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-studio-bg flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl border-4 border-duo-green border-t-transparent animate-spin mx-auto" />
          <p className="text-sm font-extrabold text-slate-300">Loading GameDev Academy...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  if (activeLesson) {
    return <LessonPlayerPage lesson={activeLesson} onExit={() => setActiveLesson(null)} />;
  }

  return (
    <AppShell activeTab={activeTab} onTabChange={setActiveTab}>
      {activeTab === 'learn' && (
        <LearnPathPage onStartLesson={setActiveLesson} onNavigate={setActiveTab} />
      )}
      {activeTab === 'sandbox' && <SandboxPage />}
      {activeTab === 'quests' && <QuestsBadgesPage section="quests" />}
      {activeTab === 'badges' && <QuestsBadgesPage section="badges" />}
      {activeTab === 'leaderboard' && <LeaderboardPage />}
      {activeTab === 'profile' && <ProfilePage />}
    </AppShell>
  );
};

export const App: React.FC = () => (
  <AuthProvider>
    <InnerApp />
  </AuthProvider>
);

export default App;
