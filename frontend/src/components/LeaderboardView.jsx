import React from 'react';
import { Trophy, Flame, RefreshCw, UserCheck } from 'lucide-react';

export default function LeaderboardView({
  leaderboard,
  loading,
  onRefresh,
  currentUser,
  isGuest,
  onOpenAuth,
  onOpenProfile
}) {
  const entries = leaderboard?.entries || [];
  const topThree = entries.slice(0, 3);

  return (
    <div className="arenaStack">
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h3>
              <Trophy size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              DSA Arena Leaderboard
            </h3>
            <p>
              {leaderboard
                ? `${leaderboard.totalChallengers} active challengers · ${leaderboard.totalSolves} total solves across the 207-problem arena`
                : 'Live rankings by XP, solved count, and daily coding streak'}
            </p>
          </div>
          <div className="headerBtnGroup">
            <button className="btnGhost sm" onClick={onRefresh} disabled={loading}>
              <RefreshCw size={14} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>
            {!isGuest && currentUser ? (
              <button className="btnPrimary sm" onClick={onOpenProfile}>
                <UserCheck size={14} />
                <span>Edit Profile</span>
              </button>
            ) : (
              <button className="btnPrimary sm" onClick={onOpenAuth}>
                <span>Join Leaderboard</span>
              </button>
            )}
          </div>
        </div>

        {topThree.length > 0 && (
          <div className="podiumGrid">
            {topThree.map((entry) => (
              <div
                key={entry.id}
                className={`podiumCard pos${entry.position} ${
                  currentUser?.id === entry.id ? 'isMe' : ''
                }`}
              >
                <div className="podiumRank">#{entry.position}</div>
                <div
                  className="avatarCircle"
                  style={{ backgroundColor: entry.avatarColor || '#6366f1' }}
                >
                  {(entry.displayName || 'C').slice(0, 2).toUpperCase()}
                </div>
                <strong>{entry.displayName}</strong>
                <span
                  className="rankTag"
                  style={{ color: entry.rank?.color || '#6366f1' }}
                >
                  {entry.rank?.name}
                </span>
                <div className="podiumStats">
                  <span>
                    <b>{entry.xp.toLocaleString()}</b> XP
                  </span>
                  <span>
                    <b>{entry.completed}</b>/207
                  </span>
                  <span className="streakMini">
                    <Flame size={13} /> {entry.currentStreak}d
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="panel tablePanel">
        <div className="tableScroll">
          <table className="dataTable">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Challenger</th>
                <th>Tier</th>
                <th>Solved</th>
                <th>Current Streak</th>
                <th>Best Streak</th>
                <th>Badges</th>
                <th>Total XP</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="emptyTable">
                    {loading
                      ? 'Loading leaderboard from server…'
                      : 'No public challengers on the leaderboard yet. Sign up to claim #1!'}
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const isMe = currentUser?.id === entry.id;
                  return (
                    <tr key={entry.id} className={isMe ? 'rowHighlight' : ''}>
                      <td className="mono">#{entry.position}</td>
                      <td>
                        <div className="challengerCell">
                          <span
                            className="avatarMini"
                            style={{ backgroundColor: entry.avatarColor || '#6366f1' }}
                          >
                            {(entry.displayName || 'C').slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <strong>
                              {entry.displayName} {isMe && <span className="meTag">You</span>}
                            </strong>
                            {entry.bio && <small>{entry.bio}</small>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span
                          className="rankText"
                          style={{ color: entry.rank?.color || '#6366f1' }}
                        >
                          {entry.rank?.name}
                        </span>
                      </td>
                      <td>
                        <strong>{entry.completed}</strong> / {entry.total} ({entry.progressPct}%)
                      </td>
                      <td>
                        <span className="streakMini">
                          <Flame size={13} /> {entry.currentStreak}d
                        </span>
                      </td>
                      <td className="mono">{entry.longestStreak}d</td>
                      <td className="mono">{entry.badgesUnlocked}</td>
                      <td>
                        <strong>{entry.xp.toLocaleString()}</strong> XP
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
