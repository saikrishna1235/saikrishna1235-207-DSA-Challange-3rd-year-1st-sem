import React, { useMemo, useState } from 'react';
import {
  Flame,
  Trophy,
  CheckCircle2,
  CalendarCheck,
  Sparkles,
  Lock
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import BadgeIcon from './BadgeIcon.jsx';
import { formatHumanDate } from '../utils/leetcode.js';

export default function Dashboard({ stats }) {
  const [hoveredDay, setHoveredDay] = useState(null);

  const sessionData = useMemo(() => {
    if (!stats?.sessionProgress) return [];
    return Object.entries(stats.sessionProgress).map(([num, s]) => ({
      name: `S${num}`,
      topic: s.topic,
      done: s.done,
      remaining: Math.max(0, s.total - s.done),
      total: s.total
    }));
  }, [stats]);

  const heatmapWeeks = useMemo(() => {
    const items = stats?.heatmap || [];
    if (!items.length) return [];
    const weeks = [];
    let currentWeek = [];

    // Align first day to Sunday=0..Saturday=6 column grid
    const firstDayOfWeek = new Date(`${items[0].date}T00:00:00`).getDay();
    for (let i = 0; i < firstDayOfWeek; i++) {
      currentWeek.push(null);
    }

    for (const day of items) {
      currentWeek.push(day);
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) {
      while (currentWeek.length < 7) currentWeek.push(null);
      weeks.push(currentWeek);
    }
    return weeks;
  }, [stats]);

  if (!stats) {
    return <div className="panel">Loading challenge analytics…</div>;
  }

  const diff = stats.difficultyProgress || {
    Easy: { total: 69, done: 0 },
    Medium: { total: 99, done: 0 },
    Hard: { total: 39, done: 0 }
  };

  return (
    <div className="arenaStack">
      {/* Top 4 KPI Cards */}
      <div className="kpiGrid">
        <div className="kpiCard">
          <div className="kpiTop">
            <span>Current Streak</span>
            <Flame size={18} className="kpiIcon fire" />
          </div>
          <div className="kpiVal">{stats.streak?.current || 0} Days</div>
          <div className="kpiSub">
            Longest: {stats.streak?.longest || 0}d · {stats.streak?.freezesLeft ?? 2} freezes left
          </div>
        </div>

        <div className="kpiCard">
          <div className="kpiTop">
            <span>Total Experience</span>
            <Sparkles size={18} className="kpiIcon accent" />
          </div>
          <div className="kpiVal">{stats.xp.toLocaleString()} XP</div>
          <div className="kpiSub">
            {stats.rank?.name}
            {stats.rank?.nextRank ? ` · ${stats.rank.nextRank.xpNeeded} XP to ${stats.rank.nextRank.name}` : ' · Max Rank!'}
          </div>
        </div>

        <div className="kpiCard">
          <div className="kpiTop">
            <span>Curriculum Mastery</span>
            <CheckCircle2 size={18} className="kpiIcon success" />
          </div>
          <div className="kpiVal">
            {stats.completed} / {stats.total}
          </div>
          <div className="kpiSub">
            {stats.progress.toFixed(1)}% complete · {stats.inProgress} in progress
          </div>
        </div>

        <div className="kpiCard">
          <div className="kpiTop">
            <span>Active Coding Days</span>
            <CalendarCheck size={18} className="kpiIcon info" />
          </div>
          <div className="kpiVal">{stats.streak?.activeDays || 0} Days</div>
          <div className="kpiSub">
            Today: {stats.streak?.todaySolved || 0}/{stats.streak?.dailyGoal || 2} goal ·{' '}
            {stats.badgesUnlocked || 0} badges
          </div>
        </div>
      </div>

      {/* 92-Day Challenge Heatmap */}
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h3>92-Day Consistency Heatmap</h3>
            <p>
              {hoveredDay
                ? `${formatHumanDate(hoveredDay.date)} — ${hoveredDay.solved} solved (${hoveredDay.planned} planned) · +${hoveredDay.xp} XP${hoveredDay.isFreeze ? ' · Streak Freeze Used' : ''}`
                : 'Oct 5, 2026 → Jan 4, 2027 · Hover any day to inspect daily output'}
            </p>
          </div>
          <div className="heatLegend">
            <span>Less</span>
            <span className="heatCell lvl0" />
            <span className="heatCell lvl1" />
            <span className="heatCell lvl2" />
            <span className="heatCell lvl3" />
            <span className="heatCell freeze" title="Streak Freeze" />
            <span>Freeze</span>
          </div>
        </div>

        <div className="heatmapWrap">
          <div className="heatmapDaysCol">
            <span>Sun</span>
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
          </div>
          <div className="heatmapGrid">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="heatWeek">
                {week.map((day, dIdx) => {
                  if (!day) return <span key={dIdx} className="heatCell empty" />;
                  let lvl = 'lvl0';
                  if (day.isFreeze && day.solved === 0) lvl = 'freeze';
                  else if (day.solved >= 3) lvl = 'lvl3';
                  else if (day.solved === 2) lvl = 'lvl2';
                  else if (day.solved === 1) lvl = 'lvl1';

                  const isToday = day.date === stats.todayChallenge?.date;
                  return (
                    <span
                      key={day.date}
                      className={`heatCell ${lvl} ${isToday ? 'todayRing' : ''}`}
                      onMouseEnter={() => setHoveredDay(day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      title={`${day.date}: ${day.solved} solved`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Difficulty Breakdown + Session Progress Chart */}
      <div className="twoColGrid">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h3>Difficulty Breakdown</h3>
              <p>XP weighted: Easy (+50) · Medium (+100) · Hard (+180)</p>
            </div>
          </div>
          <div className="diffStack">
            {['Easy', 'Medium', 'Hard'].map((level) => {
              const item = diff[level] || { total: 0, done: 0 };
              const pct = item.total ? Math.round((item.done / item.total) * 100) : 0;
              return (
                <div key={level} className="diffRow">
                  <div className="diffLabelRow">
                    <span className={`diffBadge ${level.toLowerCase()}`}>{level}</span>
                    <span className="diffNums">
                      <strong>{item.done}</strong> / {item.total} ({pct}%)
                    </span>
                  </div>
                  <div className="progressBar">
                    <span
                      className={`fill ${level.toLowerCase()}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h3>Session Mastery (S1–S15)</h3>
              <p>Problems solved vs remaining per curriculum track</p>
            </div>
          </div>
          <div className="chartBox">
            <ResponsiveContainer width="100%" height={235}>
              <BarChart data={sessionData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface-elevated)',
                    border: '1px solid var(--border)',
                    borderRadius: '10px',
                    color: 'var(--text)'
                  }}
                />
                <Bar dataKey="done" stackId="a" fill="#6366f1" radius={[0, 0, 0, 0]} name="Solved" />
                <Bar dataKey="remaining" stackId="a" fill="var(--track-muted)" radius={[4, 4, 0, 0]} name="Remaining" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Achievement Badges */}
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h3>
              <Trophy size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Achievement Badges ({stats.badgesUnlocked || 0}/{stats.badges?.length || 0})
            </h3>
            <p>Unlock milestones through consistency, speed, and hard problems</p>
          </div>
        </div>

        <div className="badgesGrid">
          {(stats.badges || []).map((badge) => (
            <div
              key={badge.id}
              className={`badgeCard ${badge.unlocked ? 'unlocked' : 'locked'}`}
            >
              <div className="badgeIconWrap">
                <BadgeIcon name={badge.icon} size={20} />
              </div>
              <div className="badgeBody">
                <div className="badgeTitleRow">
                  <strong>{badge.title}</strong>
                  {!badge.unlocked && <Lock size={12} className="mutedIcon" />}
                </div>
                <p>{badge.description}</p>
                <div className="badgeProgress">
                  <div className="miniBar">
                    <span style={{ width: `${badge.progressPct}%` }} />
                  </div>
                  <small>
                    {Math.min(badge.value, badge.target)}/{badge.target}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
