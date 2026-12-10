import React, { useMemo } from 'react';
import { ShieldCheck, Flame, Sparkles, Repeat, AlertTriangle } from 'lucide-react';

export default function AuditGuideView({ problems }) {
  const duplicates = useMemo(() => {
    const map = {};
    for (const p of problems) {
      map[p.lcNumber] ??= [];
      map[p.lcNumber].push(p);
    }
    return Object.entries(map).filter(([, list]) => list.length > 1);
  }, [problems]);

  const uniqueDates = useMemo(
    () => new Set(problems.map((p) => p.plannedDate).filter(Boolean)).size,
    [problems]
  );

  return (
    <div className="arenaStack">
      <div className="twoColGrid">
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h3>
                <Sparkles size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                Challenge Scoring & Rules
              </h3>
              <p>How XP, Ranks, Streaks, and Spaced Repetition work</p>
            </div>
          </div>

          <div className="guideList">
            <div className="guideItem">
              <Flame size={18} className="kpiIcon fire" />
              <div>
                <strong>Daily Streak & Freeze Shields</strong>
                <p>
                  Solve at least 1 curriculum problem per day to extend your streak. Each
                  account starts with 2 Streak Freezes to protect a missed day.
                </p>
              </div>
            </div>

            <div className="guideItem">
              <Sparkles size={18} className="kpiIcon accent" />
              <div>
                <strong>XP & Rank Progression</strong>
                <p>
                  Easy problems grant +50 XP, Medium +100 XP, Hard +180 XP, active streak
                  grants +15 XP/day, and completing a spaced revision awards +25 XP.
                </p>
              </div>
            </div>

            <div className="guideItem">
              <Repeat size={18} className="kpiIcon info" />
              <div>
                <strong>Spaced Repetition Memory Lock</strong>
                <p>
                  Inside any problem's Notes Drawer, rate confidence (1–5) and schedule a
                  follow-up (+1d, +3d, +7d, +14d) so tough patterns stay fresh for interviews.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panelHeader">
            <div>
              <h3>
                <ShieldCheck size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
                Curriculum Integrity Audit
              </h3>
              <p>Verified against the audited 207-problem syllabus</p>
            </div>
          </div>

          <div className="auditMetrics">
            <div className="auditMetric">
              <span>Expected</span>
              <strong>207</strong>
            </div>
            <div className="auditMetric">
              <span>Loaded</span>
              <strong>{problems.length}</strong>
            </div>
            <div className="auditMetric">
              <span>Scheduled Days</span>
              <strong>{uniqueDates}</strong>
            </div>
            <div className="auditMetric">
              <span>Unscheduled</span>
              <strong>{problems.filter((p) => !p.plannedDate).length}</strong>
            </div>
          </div>

          <div className="dupBox">
            <h4>
              <AlertTriangle size={15} /> Intentional Curriculum Repetitions ({duplicates.length})
            </h4>
            <p className="mutedText">
              Repeated LeetCode problems across sessions represent deliberate reinforcement drills.
            </p>
            <div className="dupList">
              {duplicates.map(([lc, list]) => (
                <div key={lc} className="dupRow">
                  <span className="lcTag">LC {lc}</span>
                  <strong>{list[0].problemName}</strong>
                  <span className="mutedText">
                    {list.map((x) => `#${x.problemNumber} (S${x.sessionNumber})`).join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
