import React from 'react';
import {
  Flame,
  LayoutDashboard,
  ListChecks,
  CalendarDays,
  Layers,
  Repeat,
  Trophy,
  ShieldCheck,
  Sun,
  Moon,
  LogIn,
  LogOut,
  Settings,
  Menu,
  X,
  Zap
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'today', label: "Today's Arena", icon: Zap },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'problems', label: 'All Problems', icon: ListChecks },
  { id: 'daily', label: 'Daily Plan', icon: CalendarDays },
  { id: 'sessions', label: 'Topic Tracks', icon: Layers },
  { id: 'revision', label: 'Revision Queue', icon: Repeat },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'audit', label: 'Audit & Guide', icon: ShieldCheck }
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  stats,
  user,
  isGuest,
  theme,
  onToggleTheme,
  onOpenAuth,
  onOpenProfile,
  onLogout,
  mobileOpen,
  setMobileOpen
}) {
  const todayRemaining = (stats?.todayChallenge?.scheduled || []).filter(
    (p) => p.progress?.status !== 'Done'
  ).length;
  const revisionCount = stats?.revisionQueue?.length || 0;

  return (
    <>
      <div className="mobileBar">
        <button
          className="iconBtn"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
        <div className="mobileBrand">
          <span className="brandMark">207</span>
          <span>DSA Arena</span>
        </div>
        <div className="mobileRight">
          <span className="streakMini">
            <Flame size={14} /> {stats?.streak?.current || 0}d
          </span>
          <button className="iconBtn" onClick={onToggleTheme} aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="sidebarBackdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebarTop">
          <div className="brandRow">
            <div className="brandLogo">207</div>
            <div>
              <div className="brandTitle">DSA Arena</div>
              <div className="brandSub">92-Day Mastery Challenge</div>
            </div>
          </div>

          <div className="rankCard">
            <div className="rankCardRow">
              <span
                className="rankDot"
                style={{ backgroundColor: stats?.rank?.color || '#6366f1' }}
              />
              <span className="rankName">{stats?.rank?.name || 'Bronze Initiate'}</span>
              <span className="streakPill">
                <Flame size={13} /> {stats?.streak?.current || 0}d
              </span>
            </div>
            <div className="xpTrack">
              <div
                className="xpFill"
                style={{ width: `${stats?.rank?.progressPct || 0}%` }}
              />
            </div>
            <div className="rankMeta">
              <span>{stats?.xp || 0} XP</span>
              <span>
                {stats?.completed || 0}/{stats?.total || 207} solved
              </span>
            </div>
          </div>
        </div>

        <nav className="navList">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge =
              item.id === 'today' && todayRemaining > 0
                ? todayRemaining
                : item.id === 'revision' && revisionCount > 0
                  ? revisionCount
                  : null;
            return (
              <button
                key={item.id}
                className={`navBtn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {badge !== null && <span className="navBadge">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="sidebarFooter">
          <button className="footerBtn" onClick={onToggleTheme}>
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {!isGuest && user ? (
            <>
              <button className="footerBtn" onClick={onOpenProfile}>
                <Settings size={16} />
                <span>{user.displayName || 'Challenger Profile'}</span>
              </button>
              <button className="footerBtn danger" onClick={onLogout}>
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <button className="footerBtn primary" onClick={onOpenAuth}>
              <LogIn size={16} />
              <span>Sign In / Join Arena</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
