import React, { useMemo, useState } from 'react';
import { CheckCircle2, CalendarDays } from 'lucide-react';
import { formatHumanDate, formatWeekday } from '../utils/leetcode.js';

export default function DailyPlanView({
  problems,
  todayDate,
  onUpdateProblem,
  onOpenDrawer
}) {
  const [viewMode, setViewMode] = useState('ALL'); // 'ALL' | 'UPCOMING' | 'BACKLOG' | 'COMPLETED'

  const days = useMemo(() => {
    const grouped = {};
    for (const p of problems) {
      if (!p.plannedDate) continue;
      grouped[p.plannedDate] ??= [];
      grouped[p.plannedDate].push(p);
    }

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => {
        const doneCount = list.filter((x) => x.progress?.status === 'Done').length;
        return {
          date,
          problems: list,
          doneCount,
          totalCount: list.length,
          allDone: doneCount === list.length
        };
      });
  }, [problems]);

  const filteredDays = useMemo(() => {
    return days.filter((d) => {
      if (viewMode === 'UPCOMING') return d.date >= todayDate;
      if (viewMode === 'BACKLOG') return d.date < todayDate && !d.allDone;
      if (viewMode === 'COMPLETED') return d.allDone;
      return true;
    });
  }, [days, viewMode, todayDate]);

  return (
    <div className="arenaStack">
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h3>
              <CalendarDays size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              92-Day Roadmap ({days.length} Active Dates)
            </h3>
            <p>Oct 5, 2026 → Jan 4, 2027 · Click any problem pill to open notes or toggle completion</p>
          </div>
          <div className="segmented">
            {[
              ['ALL', 'All Days'],
              ['UPCOMING', 'Today & Upcoming'],
              ['BACKLOG', 'Backlog'],
              ['COMPLETED', 'Completed']
            ].map(([id, label]) => (
              <button
                key={id}
                className={viewMode === id ? 'active' : ''}
                onClick={() => setViewMode(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="dailyGrid">
        {filteredDays.map((day) => {
          const isToday = day.date === todayDate;
          const pct = Math.round((day.doneCount / day.totalCount) * 100);
          return (
            <div
              key={day.date}
              className={`dayCard ${day.allDone ? 'allDone' : ''} ${isToday ? 'isToday' : ''}`}
            >
              <div className="dayCardTop">
                <div>
                  <div className="dayTitleRow">
                    <strong>{formatHumanDate(day.date)}</strong>
                    <span className="weekdayTag">{formatWeekday(day.date)}</span>
                    {isToday && <span className="todayTag">TODAY</span>}
                  </div>
                </div>
                <span className="dayRatio">
                  {day.doneCount}/{day.totalCount}
                </span>
              </div>

              <div className="miniBar">
                <span style={{ width: `${pct}%` }} />
              </div>

              <div className="dayProbList">
                {day.problems.map((p) => {
                  const isDone = p.progress?.status === 'Done';
                  return (
                    <div key={p.problemNumber} className={`dayProbItem ${isDone ? 'done' : ''}`}>
                      <button
                        className={`dayCheck ${isDone ? 'done' : ''}`}
                        onClick={() =>
                          onUpdateProblem(p, {
                            status: isDone ? 'Not Started' : 'Done',
                            solvedDate: isDone ? '' : todayDate
                          })
                        }
                        title={isDone ? 'Mark Not Started' : 'Mark Solved'}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                      <button
                        className="dayProbName"
                        onClick={() => onOpenDrawer(p)}
                      >
                        <span className="probNum">#{p.problemNumber}</span>
                        <span>{p.problemName}</span>
                      </button>
                      <span className={`diffDot ${p.difficulty.toLowerCase()}`} title={p.difficulty} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
