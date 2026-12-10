import React from 'react';
import {
  Repeat,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Star
} from 'lucide-react';
import { formatHumanDate, getLeetCodeUrl } from '../utils/leetcode.js';

export default function RevisionView({
  problems,
  stats,
  todayDate,
  onUpdateProblem,
  onOpenDrawer
}) {
  const queue = stats?.revisionQueue || [];
  const revisedList = problems.filter((p) => p.progress?.revisionNeeded === 'Done');

  return (
    <div className="arenaStack">
      <section className="panel">
        <div className="panelHeader">
          <div>
            <h3>
              <Repeat size={18} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
              Spaced Repetition Queue ({queue.length} due)
            </h3>
            <p>
              Problems flagged for review or scheduled for spaced repetition. Completing a
              revision awards +25 bonus XP.
            </p>
          </div>
          <div className="revSummaryPill">
            Revised Total: <strong>{revisedList.length}</strong>
          </div>
        </div>

        {queue.length === 0 ? (
          <div className="emptyBox">
            No revisions due right now! Flag any tricky problem in the Solution Drawer to
            schedule a +1d, +3d, +7d, or +14d review.
          </div>
        ) : (
          <div className="revisionList">
            {queue.map((item) => {
              const prob = problems.find((p) => p.problemNumber === item.problemNumber);
              if (!prob) return null;
              return (
                <div key={item.problemNumber} className="revisionCard">
                  <div className="revMain">
                    <div className="revTop">
                      <span className="probNum">#{item.problemNumber}</span>
                      <span className={`diffBadge ${item.difficulty.toLowerCase()}`}>
                        {item.difficulty}
                      </span>
                      <span className="lcTag">LC {item.lcNumber}</span>
                      <span className="sessionTag">
                        S{item.sessionNumber} · {item.sessionTopic}
                      </span>
                    </div>
                    <h4>{item.problemName}</h4>
                    {item.approach && (
                      <p className="revApproach">Pattern: {item.approach}</p>
                    )}
                    <div className="revMeta">
                      <span className="confidenceMini">
                        <Star size={13} /> Confidence: {item.confidence}/5
                      </span>
                      {item.nextReviewAt && (
                        <span>
                          Due: {formatHumanDate(String(item.nextReviewAt).slice(0, 10))}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="revActions">
                    <a
                      className="btnGhost sm"
                      href={getLeetCodeUrl(item.problemName, item.lcNumber)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={14} />
                      <span>LeetCode</span>
                    </a>
                    <button
                      className="btnGhost sm"
                      onClick={() => onOpenDrawer(prob)}
                    >
                      <FileCode2 size={14} />
                      <span>Review Notes</span>
                    </button>
                    <button
                      className="btnSuccess sm"
                      onClick={() =>
                        onUpdateProblem(prob, {
                          revisionNeeded: 'Done',
                          nextReviewAt: null,
                          solvedDate: prob.progress?.solvedDate || todayDate
                        })
                      }
                    >
                      <CheckCircle2 size={14} />
                      <span>Mark Revised (+25 XP)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {revisedList.length > 0 && (
        <section className="panel">
          <div className="panelHeader">
            <div>
              <h3>Recently Mastered Revisions ({revisedList.length})</h3>
              <p>Problems you revisited and locked into long-term memory</p>
            </div>
          </div>
          <div className="revisedChips">
            {revisedList.map((p) => (
              <button
                key={p.problemNumber}
                className="revisedChip"
                onClick={() => onOpenDrawer(p)}
              >
                <CheckCircle2 size={13} />
                <span>
                  #{p.problemNumber} {p.problemName}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
