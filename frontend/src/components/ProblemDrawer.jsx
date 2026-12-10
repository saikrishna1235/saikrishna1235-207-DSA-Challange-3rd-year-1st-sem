import React, { useEffect, useState } from 'react';
import {
  X,
  ExternalLink,
  Save,
  Star,
  Clock,
  Play,
  Pause,
  RotateCcw
} from 'lucide-react';
import { formatDuration, getLeetCodeUrl, shiftIsoDate } from '../utils/leetcode.js';

export default function ProblemDrawer({
  problem,
  todayDate,
  onClose,
  onSave
}) {
  const prog = problem?.progress || {};

  const [status, setStatus] = useState(prog.status || 'Not Started');
  const [approach, setApproach] = useState(prog.approach || '');
  const [notes, setNotes] = useState(prog.notes || '');
  const [timeComplexity, setTimeComplexity] = useState(prog.timeComplexity || '');
  const [spaceComplexity, setSpaceComplexity] = useState(prog.spaceComplexity || '');
  const [language, setLanguage] = useState(prog.language || 'cpp');
  const [codeSnippet, setCodeSnippet] = useState(prog.codeSnippet || '');
  const [timeTaken, setTimeTaken] = useState(prog.timeTaken || '');
  const [confidence, setConfidence] = useState(prog.confidence ?? 3);
  const [revisionNeeded, setRevisionNeeded] = useState(prog.revisionNeeded || 'No');
  const [nextReviewAt, setNextReviewAt] = useState(
    prog.nextReviewAt ? String(prog.nextReviewAt).slice(0, 10) : ''
  );

  const [timerSecs, setTimerSecs] = useState(prog.solveSeconds || 0);
  const [running, setRunning] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setTimerSecs((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!problem) return null;

  const scheduleReview = (days) => {
    const target = shiftIsoDate(todayDate, days);
    setNextReviewAt(target);
    setRevisionNeeded('Needed');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setRunning(false);
    try {
      const autoMins =
        !timeTaken && timerSecs > 0
          ? `${Math.max(1, Math.round(timerSecs / 60))}m`
          : timeTaken;
      await onSave(problem, {
        status,
        approach,
        notes,
        timeComplexity,
        spaceComplexity,
        language,
        codeSnippet,
        timeTaken: autoMins,
        solveSeconds: timerSecs,
        confidence,
        revisionNeeded,
        solvedDate: status === 'Done' ? prog.solvedDate || todayDate : '',
        nextReviewAt: nextReviewAt || null
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="drawerBackdrop" onClick={onClose}>
      <div className="drawerPanel" onClick={(e) => e.stopPropagation()}>
        <div className="drawerHeader">
          <div>
            <div className="drawerMeta">
              <span className="probNum">#{problem.problemNumber}</span>
              <span className={`diffBadge ${problem.difficulty.toLowerCase()}`}>
                {problem.difficulty}
              </span>
              <span className="lcTag">LC {problem.lcNumber}</span>
              <span className="sessionTag">
                S{problem.sessionNumber} · {problem.sessionTopic}
              </span>
            </div>
            <h2>{problem.problemName}</h2>
          </div>
          <div className="drawerTopBtns">
            <a
              className="btnGhost sm"
              href={getLeetCodeUrl(problem.problemName, problem.lcNumber)}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={14} />
              <span>LeetCode</span>
            </a>
            <button className="iconBtn" onClick={onClose} aria-label="Close drawer">
              <X size={18} />
            </button>
          </div>
        </div>

        <form className="drawerForm" onSubmit={handleSave}>
          {/* Built-in Timer Bar */}
          <div className="drawerTimerBar">
            <div className="drawerTimerInfo">
              <Clock size={15} />
              <span>Tracked Solve Time:</span>
              <strong className="mono">{formatDuration(timerSecs)}</strong>
            </div>
            <div className="drawerTimerBtns">
              <button
                type="button"
                className="btnGhost sm"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? <Pause size={14} /> : <Play size={14} />}
                <span>{running ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                className="btnGhost sm"
                onClick={() => {
                  setRunning(false);
                  setTimerSecs(0);
                }}
              >
                <RotateCcw size={14} />
              </button>
            </div>
          </div>

          <div className="formGrid">
            <label className="field">
              <span>Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Done">Done</option>
              </select>
            </label>

            <label className="field">
              <span>Time Taken</span>
              <input
                type="text"
                placeholder="e.g. 18m"
                value={timeTaken}
                onChange={(e) => setTimeTaken(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Time Complexity</span>
              <input
                type="text"
                placeholder="e.g. O(n log n)"
                value={timeComplexity}
                onChange={(e) => setTimeComplexity(e.target.value)}
              />
            </label>

            <label className="field">
              <span>Space Complexity</span>
              <input
                type="text"
                placeholder="e.g. O(n)"
                value={spaceComplexity}
                onChange={(e) => setSpaceComplexity(e.target.value)}
              />
            </label>
          </div>

          {/* Confidence & Spaced Repetition */}
          <div className="formGrid">
            <div className="field">
              <span>Confidence Level</span>
              <div className="starRow">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className={`starBtn ${star <= confidence ? 'filled' : ''}`}
                    onClick={() => setConfidence(star)}
                  >
                    <Star size={16} />
                  </button>
                ))}
              </div>
            </div>

            <label className="field">
              <span>Revision Status</span>
              <select
                value={revisionNeeded}
                onChange={(e) => setRevisionNeeded(e.target.value)}
              >
                <option value="No">No Revision Needed</option>
                <option value="Needed">Revision Needed</option>
                <option value="Done">Revision Completed (+25 XP)</option>
              </select>
            </label>
          </div>

          <div className="field">
            <div className="fieldRow">
              <span>Next Spaced Review Date</span>
              <div className="quickDates">
                <button type="button" onClick={() => scheduleReview(1)}>
                  +1d
                </button>
                <button type="button" onClick={() => scheduleReview(3)}>
                  +3d
                </button>
                <button type="button" onClick={() => scheduleReview(7)}>
                  +7d
                </button>
                <button type="button" onClick={() => scheduleReview(14)}>
                  +14d
                </button>
              </div>
            </div>
            <input
              type="date"
              value={nextReviewAt}
              onChange={(e) => setNextReviewAt(e.target.value)}
            />
          </div>

          <label className="field">
            <span>Core Pattern / Key Intuition</span>
            <input
              type="text"
              placeholder="e.g. Monotonic decreasing stack tracking next greater element"
              value={approach}
              onChange={(e) => setApproach(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Detailed Notes & Edge Cases</span>
            <textarea
              rows={3}
              placeholder="Write edge cases, pitfalls, or alternative approaches..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="field">
            <div className="fieldRow">
              <span>Solution Code Snippet</span>
              <select
                className="langSelect"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="cpp">C++</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
            <textarea
              rows={6}
              className="codeInput"
              placeholder="// Paste your clean accepted solution here..."
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
            />
          </div>

          <div className="drawerActions">
            <button type="button" className="btnGhost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btnPrimary" disabled={saving}>
              <Save size={15} />
              <span>{saving ? 'Saving…' : 'Save Progress'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
