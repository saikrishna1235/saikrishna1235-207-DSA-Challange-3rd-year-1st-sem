import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export default function SessionsView({ problems, onSelectSession }) {
  const sessions = useMemo(() => {
    const map = {};
    for (const p of problems) {
      map[p.sessionNumber] ??= {
        sessionNumber: p.sessionNumber,
        topic: p.sessionTopic,
        total: 0,
        done: 0,
        easy: 0,
        medium: 0,
        hard: 0
      };
      const s = map[p.sessionNumber];
      s.total += 1;
      if (p.progress?.status === 'Done') s.done += 1;
      if (p.difficulty === 'Easy') s.easy += 1;
      if (p.difficulty === 'Medium') s.medium += 1;
      if (p.difficulty === 'Hard') s.hard += 1;
    }
    return Object.values(map).sort((a, b) => a.sessionNumber - b.sessionNumber);
  }, [problems]);

  return (
    <div className="sessionsGrid">
      {sessions.map((s) => {
        const pct = s.total ? Math.round((s.done / s.total) * 100) : 0;
        const complete = s.done === s.total && s.total > 0;
        return (
          <div key={s.sessionNumber} className={`sessionCard ${complete ? 'complete' : ''}`}>
            <div className="sessionTop">
              <span className="sessionBadge">Session {s.sessionNumber}</span>
              {complete ? (
                <span className="completeBadge">
                  <CheckCircle2 size={14} /> Mastered
                </span>
              ) : (
                <span className="pctBadge">{pct}%</span>
              )}
            </div>

            <h3>{s.topic}</h3>

            <div className="sessionStatsRow">
              <span className="diffText easy">{s.easy} Easy</span>
              <span className="diffText medium">{s.medium} Med</span>
              <span className="diffText hard">{s.hard} Hard</span>
            </div>

            <div className="sessionFooter">
              <div className="progressBar">
                <span className="fill accent" style={{ width: `${pct}%` }} />
              </div>
              <div className="sessionBottomRow">
                <span>
                  <strong>{s.done}</strong> / {s.total} solved
                </span>
                <button
                  className="inlineActionBtn"
                  onClick={() => onSelectSession(String(s.sessionNumber))}
                >
                  <span>Open Track</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
