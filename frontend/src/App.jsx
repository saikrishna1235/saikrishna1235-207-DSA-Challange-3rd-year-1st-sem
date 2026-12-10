import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import rawCurriculum from './data/curriculum.json';
import { apiFetch } from './utils/api.js';
import {
  buildSeededDemoProgress,
  computeClientStats,
  normalizeCurriculum
} from './utils/gamification.js';
import { getLocalIsoDate } from './utils/leetcode.js';
import Sidebar from './components/Sidebar.jsx';
import TodayArena from './components/TodayArena.jsx';
import Dashboard from './components/Dashboard.jsx';
import ProblemsView from './components/ProblemsView.jsx';
import ProblemDrawer from './components/ProblemDrawer.jsx';
import DailyPlanView from './components/DailyPlanView.jsx';
import SessionsView from './components/SessionsView.jsx';
import RevisionView from './components/RevisionView.jsx';
import LeaderboardView from './components/LeaderboardView.jsx';
import AuditGuideView from './components/AuditGuideView.jsx';
import { AuthModal, ProfileModal } from './components/AuthModal.jsx';

const DEMO_STORAGE_KEY = 'dsa_arena_demo_v1';
const THEME_STORAGE_KEY = 'dsa_arena_theme';

const TAB_TITLES = {
  today: { title: "Today's Arena", sub: 'Daily Coding Mission, Focus Timer & Live Streak' },
  dashboard: { title: 'Challenge Dashboard', sub: '92-Day Consistency Heatmap, XP & Achievement Badges' },
  problems: { title: 'All 207 Problems', sub: 'Search, Filter, Track & Log Code Solutions' },
  daily: { title: 'Daily Plan', sub: '05 Oct 2026 → 04 Jan 2027 · 92 Scheduled Days' },
  sessions: { title: '15 Topic Tracks', sub: 'Structured Mastery from Arrays to Mock Contests' },
  revision: { title: 'Revision Queue', sub: 'Spaced Repetition & Pattern Retention' },
  leaderboard: { title: 'Arena Leaderboard', sub: 'Public Challenger Rankings & Personal Profile' },
  audit: { title: 'Audit & Guide', sub: 'Scoring Mechanics & 207-Problem Curriculum Verification' }
};

function loadDemoProgressMap(baseProblems, todayDate) {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  const seeded = buildSeededDemoProgress(baseProblems, todayDate);
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore storage errors
  }
  return seeded;
}

export default function App() {
  const todayDate = useMemo(() => getLocalIsoDate(), []);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activeTab, setActiveTab] = useState('today');
  const [sessionFilterForProblems, setSessionFilterForProblems] = useState('ALL');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(true);
  const [problems, setProblems] = useState(() => normalizeCurriculum(rawCurriculum));
  const [serverStats, setServerStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [lbLoading, setLbLoading] = useState(false);

  const [drawerProblem, setDrawerProblem] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const showToast = useCallback((message, kind = 'success') => {
    setToast({ message, kind, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const loadGuestArena = useCallback(async () => {
    let base = normalizeCurriculum(rawCurriculum);
    try {
      const apiProblems = await apiFetch('/problems/curriculum');
      if (Array.isArray(apiProblems) && apiProblems.length > 0) {
        base = normalizeCurriculum(apiProblems);
      }
    } catch {
      // Offline / fallback uses bundled curriculum.json seamlessly
    }
    const demoMap = loadDemoProgressMap(base, todayDate);
    setProblems(
      base.map((p) => ({
        ...p,
        progress: { ...p.progress, ...(demoMap[p.problemNumber] || {}) }
      }))
    );
    setServerStats(null);
    setIsGuest(true);
    setUser(null);
  }, [todayDate]);

  const loadAuthenticatedArena = useCallback(async () => {
    const [probList, dashData] = await Promise.all([
      apiFetch('/problems'),
      apiFetch(`/dashboard?date=${todayDate}`)
    ]);
    setProblems(normalizeCurriculum(probList));
    setServerStats(dashData);
    setIsGuest(false);
  }, [todayDate]);

  const loadLeaderboard = useCallback(async () => {
    setLbLoading(true);
    try {
      const data = await apiFetch(`/leaderboard?date=${todayDate}`);
      setLeaderboard(data);
    } catch {
      // Ignore if backend is unreachable in local demo preview
    } finally {
      setLbLoading(false);
    }
  }, [todayDate]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const me = await apiFetch('/auth/me');
        if (!active) return;
        setUser(me.user);
        await loadAuthenticatedArena();
      } catch {
        if (!active) return;
        await loadGuestArena();
      }
      if (active) loadLeaderboard();
    })();
    return () => {
      active = false;
    };
  }, [loadAuthenticatedArena, loadGuestArena, loadLeaderboard]);

  // Compute live stats (merges serverStats when available, falls back to client calculator)
  const stats = useMemo(() => {
    const clientComputed = computeClientStats(problems, user || {}, todayDate);
    if (!serverStats || !serverStats.streak) return clientComputed;
    return {
      ...clientComputed,
      ...serverStats
    };
  }, [problems, serverStats, user, todayDate]);

  const handleUpdateProblem = async (problem, patch) => {
    setError('');
    const mergedProgress = {
      ...problem.progress,
      ...patch
    };

    if (isGuest) {
      // Optimistic localStorage demo persistence
      setProblems((prev) =>
        prev.map((p) =>
          p.problemNumber === problem.problemNumber
            ? { ...p, progress: mergedProgress }
            : p
        )
      );
      try {
        const current = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || '{}');
        current[problem.problemNumber] = mergedProgress;
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(current));
      } catch {
        // ignore
      }
      if (patch.status === 'Done' && problem.progress?.status !== 'Done') {
        showToast(`Solved #${problem.problemNumber} ${problem.problemName}!`);
      } else if (patch.revisionNeeded === 'Done') {
        showToast(`Revision logged (+25 XP)!`);
      } else {
        showToast('Progress updated in Demo Sandbox');
      }
      return;
    }

    try {
      await apiFetch(`/problems/${problem.problemNumber}/progress`, {
        method: 'PUT',
        body: JSON.stringify(mergedProgress)
      });
      await loadAuthenticatedArena();
      loadLeaderboard();
      if (patch.status === 'Done' && problem.progress?.status !== 'Done') {
        showToast(`Solved #${problem.problemNumber} ${problem.problemName}! Streak & XP updated.`);
      } else if (patch.revisionNeeded === 'Done') {
        showToast('Revision completed! +25 XP earned.');
      } else {
        showToast('Saved to MongoDB');
      }
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    }
  };

  const handleUseFreeze = async (dateStr) => {
    if (isGuest) return;
    try {
      const res = await apiFetch('/auth/freeze', {
        method: 'POST',
        body: JSON.stringify({ date: dateStr })
      });
      setUser(res.user);
      await loadAuthenticatedArena();
      showToast(`Streak freeze applied for ${dateStr}`);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleResetDemo = () => {
    const base = normalizeCurriculum(rawCurriculum);
    const fresh = buildSeededDemoProgress(base, todayDate);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    setProblems(
      base.map((p) => ({
        ...p,
        progress: { ...p.progress, ...(fresh[p.problemNumber] || {}) }
      }))
    );
    showToast('Demo sandbox reset to starter streak');
  };

  const handleAuthSuccess = async (authedUser) => {
    setUser(authedUser);
    try {
      await loadAuthenticatedArena();
      loadLeaderboard();
      showToast(`Welcome, ${authedUser.displayName}! Cloud sync active.`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    await loadGuestArena();
    showToast('Signed out · Switched to Demo Sandbox');
  };

  const tabMeta = TAB_TITLES[activeTab] || TAB_TITLES.today;

  return (
    <div className="appShell">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'problems') setSessionFilterForProblems('ALL');
          setActiveTab(tab);
        }}
        stats={stats}
        user={user}
        isGuest={isGuest}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenProfile={() => setShowProfileModal(true)}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />

      <main className="mainArea">
        <header className="topHeader">
          <div>
            <div className="headerEyebrow">
              <Sparkles size={13} />
              <span>{tabMeta.sub}</span>
            </div>
            <h1>{tabMeta.title}</h1>
          </div>

          <div className="headerRight">
            {isGuest ? (
              <div className="modeBadge guest">
                <span>Demo Mode</span>
                <button
                  className="miniReset"
                  onClick={handleResetDemo}
                  title="Reset demo progress"
                >
                  <RotateCcw size={12} />
                </button>
              </div>
            ) : (
              <div className="modeBadge synced">
                <span className="pulseDot" />
                <span>Cloud Synced · {user?.displayName}</span>
              </div>
            )}
          </div>
        </header>

        {error && <div className="errorBanner">{error}</div>}

        {activeTab === 'today' && (
          <TodayArena
            problems={problems}
            stats={stats}
            onUpdateProblem={handleUpdateProblem}
            onOpenDrawer={(p) => setDrawerProblem(p)}
            onUseFreeze={handleUseFreeze}
            onNavigate={setActiveTab}
            isGuest={isGuest}
            onOpenAuth={() => setShowAuthModal(true)}
          />
        )}

        {activeTab === 'dashboard' && <Dashboard stats={stats} />}

        {activeTab === 'problems' && (
          <ProblemsView
            key={sessionFilterForProblems}
            problems={problems}
            todayDate={todayDate}
            initialSessionFilter={sessionFilterForProblems}
            onUpdateProblem={handleUpdateProblem}
            onOpenDrawer={(p) => setDrawerProblem(p)}
          />
        )}

        {activeTab === 'daily' && (
          <DailyPlanView
            problems={problems}
            todayDate={todayDate}
            onUpdateProblem={handleUpdateProblem}
            onOpenDrawer={(p) => setDrawerProblem(p)}
          />
        )}

        {activeTab === 'sessions' && (
          <SessionsView
            problems={problems}
            onSelectSession={(sessionNum) => {
              setSessionFilterForProblems(sessionNum);
              setActiveTab('problems');
            }}
          />
        )}

        {activeTab === 'revision' && (
          <RevisionView
            problems={problems}
            stats={stats}
            todayDate={todayDate}
            onUpdateProblem={handleUpdateProblem}
            onOpenDrawer={(p) => setDrawerProblem(p)}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            leaderboard={leaderboard}
            loading={lbLoading}
            onRefresh={loadLeaderboard}
            currentUser={user}
            isGuest={isGuest}
            onOpenAuth={() => setShowAuthModal(true)}
            onOpenProfile={() => setShowProfileModal(true)}
          />
        )}

        {activeTab === 'audit' && <AuditGuideView problems={problems} />}
      </main>

      {drawerProblem && (
        <ProblemDrawer
          key={drawerProblem.problemNumber}
          problem={
            problems.find((p) => p.problemNumber === drawerProblem.problemNumber) ||
            drawerProblem
          }
          todayDate={todayDate}
          onClose={() => setDrawerProblem(null)}
          onSave={handleUpdateProblem}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {showProfileModal && user && (
        <ProfileModal
          user={user}
          onClose={() => setShowProfileModal(false)}
          onSaved={(updatedUser) => {
            setUser(updatedUser);
            loadAuthenticatedArena();
            loadLeaderboard();
            showToast('Profile settings updated');
          }}
        />
      )}

      {toast && (
        <div className={`toast ${toast.kind}`}>{toast.message}</div>
      )}
    </div>
  );
}
