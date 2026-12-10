import React, { useEffect, useState } from 'react';
import {
  Flame,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  ExternalLink,
  FileCode2,
  Shield,
  Sparkles,
  Clock,
  ArrowRight
} from 'lucide-react';
import { DIFFICULTY_XP } from '../utils/gamification.js';
import { formatDuration, formatHumanDate, getLeetCodeUrl, shiftIsoDate } from '../utils/leetcode.js';

export default function TodayArena({
  problems,
  stats,
  onUpdateProblem,
  onOpenDrawer,
  onUseFreeze,
  onNavigate,
  isGuest,
  onOpenAuth
}) {
  const scheduledToday = stats?.todayChallenge?.scheduled || [];
  const backlog = stats?.todayChallenge?.backlog || [];
  const todayDate = stats?.todayChallenge?.date;

  // Pick a default focus problem: first unsolved today, else first unsolved overall
  const defaultFocus =
    scheduledToday.find((p) => p.progress?.status !== 'Done') ||
    problems.find((p) => p.progress?.status !== 'Done') ||
    problems[0];

  const [focusNum, setFocusNum] = useState(defaultFocus?.problemNumber || 1);
  const [timerMode, setTimerMode] = useState('stopwatch'); // 'stopwatch' | 'pomodoro'
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  const focusProblem =
    problems.find((p) => p.problemNumber === focusNum) || defaultFocus;

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const pomodoroLimit = 25 * 60;
  const displayClock =
    timerMode === 'pomodoro'
      ? formatDuration(Math.max(0, pomodoroLimit - seconds))
      : formatDuration(seconds);

  const handleSelectFocus = (prob) => {
    setFocusNum(prob.problemNumber);
    setRunning(false);
    setSeconds(0);
  };

  const handleCompleteFocused = async () => {
    if (!focusProblem) return;
    setRunning(false);
    const totalSecs =
      seconds > 0
        ? (focusProblem.progress?.solveSeconds || 0) + seconds
        : focusProblem.progress?.solveSeconds || 0;
    const mins = Math.max(1, Math.round(totalSecs / 60));
    await onUpdateProblem(focusProblem, {
      status: 'Done',
      solveSeconds: totalSecs,
      timeTaken: totalSecs > 0 ? `${mins}m` : focusProblem.progress?.timeTaken || '',
      solvedDate: todayDate
    });
    setSeconds(0);
  };

  const streak = stats?.streak || {};
  const goalPct = Math.min(
    100,
    Math.round(((streak.todaySolved || 0) / (streak.dailyGoal || 2)) * 100)
  );
  const yesterday = todayDate ? shiftIsoDate(todayDate, -1) : '';

  // Show upcoming unsolved problems (excluding today's scheduled and backlog items)
  const backlogNums = new Set(backlog.map((b) => b.problemNumber));
  const scheduledNums = new Set(scheduledToday.map((s) => s.problemNumber));
  const upcomingOnly = problems.filter(
    (p) =>
      p.progress?.status !== 'Done' &&
      !scheduledNums.has(p.problemNumber) &&
      !backlogNums.has(p.problemNumber) &&
      (!todayDate || !p.plannedDate || p.plannedDate >= todayDate)
  );
  const upNext = (
    upcomingOnly.length > 0
      ? upcomingOnly
      : problems.filter(
          (p) =>
            p.progress?.status !== 'Done' &&
            !scheduledNums.has(p.problemNumber) &&
            !backlogNums.has(p.problemNumber)
        )
  ).slice(0, 5);

  return (
    <div className="arenaStack">
      {/* Hero Banner */}
      <section className="heroCard">
        <div className="heroMain">
          <div className="heroEyebrow">
            <Sparkles size={14} />
            <span>Daily Coding Mission · {formatHumanDate(todayDate)}</span>
          </div>
          <h2>
            {streak.dailyGoalMet
              ? 'Daily Goal Crushed! Keep the momentum rolling.'
              : `Solve ${Math.max(1, (streak.dailyGoal || 2) - (streak.todaySolved || 0))} more problem${
                  (streak.dailyGoal || 2) - (streak.todaySolved || 0) > 1 ? 's' : ''
                } today to lock your streak`}
          </h2>
          <p>
            Stay consistent across 15 DSA tracks. Every problem solved earns XP toward{' '}
            <strong>{stats?.rank?.nextRank?.name || 'Grandmaster Coder'}</strong>.
          </p>

          <div className="heroPills">
            <div className="heroPill fire">
              <Flame size={16} />
              <div>
                <strong>{streak.current || 0} Day Streak</strong>
                <small>Best: {streak.longest || 0} days</small>
              </div>
            </div>
            <div className="heroPill shield">
              <Shield size={16} />
              <div>
                <strong>{streak.freezesLeft ?? 2} Streak Freezes</strong>
                <small>
                  {streak.yesterdayMissed && (streak.freezesLeft ?? 0) > 0 && !isGuest ? (
                    <button className="inlineLinkBtn" onClick={() => onUseFreeze(yesterday)}>
                      Protect yesterday ({yesterday})
                    </button>
                  ) : (
                    'Protects missed days'
                  )}
                </small>
              </div>
            </div>
            <div className="heroPill goal">
              <CheckCircle2 size={16} />
              <div>
                <strong>
                  {streak.todaySolved || 0} / {streak.dailyGoal || 2} Daily Goal
                </strong>
                <div className="miniBar">
                  <span style={{ width: `${goalPct}%` }} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Built-in Focus Solve Timer */}
        {focusProblem && (
          <div className="timerCard">
            <div className="timerHeader">
              <span className="timerLabel">
                <Clock size={14} /> Focus Solve Timer
              </span>
              <div className="segmented">
                <button
                  className={timerMode === 'stopwatch' ? 'active' : ''}
                  onClick={() => setTimerMode('stopwatch')}
                >
                  Stopwatch
                </button>
                <button
                  className={timerMode === 'pomodoro' ? 'active' : ''}
                  onClick={() => setTimerMode('pomodoro')}
                >
                  25m Sprint
                </button>
              </div>
            </div>

            <div className="timerTarget">
              <span className="probNum">#{focusProblem.problemNumber}</span>
              <strong className="truncate">{focusProblem.problemName}</strong>
              <span className={`diffBadge ${focusProblem.difficulty.toLowerCase()}`}>
                {focusProblem.difficulty}
              </span>
            </div>

            <div className="clockReadout">{displayClock}</div>

            <div className="timerControls">
              <button
                className="btnPrimary"
                onClick={() => setRunning((r) => !r)}
              >
                {running ? <Pause size={15} /> : <Play size={15} />}
                <span>{running ? 'Pause' : seconds > 0 ? 'Resume' : 'Start Solve'}</span>
              </button>
              <button
                className="btnGhost"
                onClick={() => {
                  setRunning(false);
                  setSeconds(0);
                }}
                title="Reset timer"
              >
                <RotateCcw size={15} />
              </button>
              <button
                className="btnSuccess"
                onClick={handleCompleteFocused}
                disabled={focusProblem.progress?.status === 'Done'}
              >
                <CheckCircle2 size={15} />
                <span>
                  {focusProblem.progress?.status === 'Done'
                    ? 'Solved'
                    : `Done (+${DIFFICULTY_XP[focusProblem.difficulty] || 75} XP)`}
                </span>
              </button>
            </div>
          </div>
        )}
      </section>

      {isGuest && (
        <div className="guestNotice">
          <div>
            <strong>Demo Sandbox Active:</strong> Try solving problems, starting the timer, and
            exploring your 92-day heatmap. Sign in or create a free account to sync progress to MongoDB.
          </div>
          <button className="btnPrimary sm" onClick={onOpenAuth}>
            Sign In / Create Account
          </button>
        </div>
      )}

      {/* Today's Scheduled Challenges */}
      <section className="sectionBlock">
        <div className="sectionHeader">
          <div>
            <h3>Today's Scheduled Challenges</h3>
            <p>
              Curriculum targets for {formatHumanDate(todayDate)} ({scheduledToday.length} problem
              {scheduledToday.length === 1 ? '' : 's'})
            </p>
          </div>
          <button className="btnGhost sm" onClick={() => onNavigate('problems')}>
            <span>Browse all 207</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {scheduledToday.length === 0 ? (
          <div className="emptyBox">
            No problems specifically scheduled for {todayDate}. Pick from Up Next below!
          </div>
        ) : (
          <div className="challengeGrid">
            {scheduledToday.map((p) => (
              <ChallengeCard
                key={p.problemNumber}
                problem={p}
                isFocused={focusProblem?.problemNumber === p.problemNumber}
                todayDate={todayDate}
                onFocus={() => handleSelectFocus(p)}
                onUpdateProblem={onUpdateProblem}
                onOpenDrawer={onOpenDrawer}
              />
            ))}
          </div>
        )}
      </section>

      {/* Backlog & Up Next */}
      <div className="twoColGrid">
        <section className="sectionBlock">
          <div className="sectionHeader">
            <div>
              <h3>Catch-Up Backlog</h3>
              <p>Earlier scheduled problems still waiting for completion</p>
            </div>
          </div>
          {backlog.length === 0 ? (
            <div className="emptyBox">Zero backlog! You are completely caught up.</div>
          ) : (
            <div className="compactList">
              {backlog.map((p) => (
                <CompactProblemRow
                  key={p.problemNumber}
                  problem={p}
                  todayDate={todayDate}
                  onFocus={() => handleSelectFocus(p)}
                  onUpdateProblem={onUpdateProblem}
                  onOpenDrawer={onOpenDrawer}
                />
              ))}
            </div>
          )}
        </section>

        <section className="sectionBlock">
          <div className="sectionHeader">
            <div>
              <h3>Up Next in Queue</h3>
              <p>Keep pushing ahead on upcoming DSA problems</p>
            </div>
          </div>
          {upNext.length === 0 ? (
            <div className="emptyBox">All 207 problems solved! Incredible achievement!</div>
          ) : (
            <div className="compactList">
              {upNext.map((p) => (
                <CompactProblemRow
                  key={p.problemNumber}
                  problem={p}
                  todayDate={todayDate}
                  onFocus={() => handleSelectFocus(p)}
                  onUpdateProblem={onUpdateProblem}
                  onOpenDrawer={onOpenDrawer}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ChallengeCard({
  problem,
  isFocused,
  todayDate,
  onFocus,
  onUpdateProblem,
  onOpenDrawer
}) {
  const status = problem.progress?.status || 'Not Started';
  const isDone = status === 'Done';
  const xp = DIFFICULTY_XP[problem.difficulty] || 75;

  return (
    <div className={`challengeCard ${isDone ? 'isDone' : ''} ${isFocused ? 'isFocused' : ''}`}>
      <div className="challengeTop">
        <div className="challengeTags">
          <span className="probNum">#{problem.problemNumber}</span>
          <span className={`diffBadge ${problem.difficulty.toLowerCase()}`}>
            {problem.difficulty}
          </span>
          <span className="xpChip">+{xp} XP</span>
        </div>
        <span className="lcTag">LC {problem.lcNumber}</span>
      </div>

      <h4>{problem.problemName}</h4>
      <div className="challengeMeta">
        Session {problem.sessionNumber} · {problem.sessionTopic}
      </div>

      <div className="challengeActions">
        <a
          className="btnGhost sm"
          href={getLeetCodeUrl(problem.problemName, problem.lcNumber)}
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink size={14} />
          <span>LeetCode</span>
        </a>
        <button className="btnGhost sm" onClick={onFocus}>
          <Clock size={14} />
          <span>{isFocused ? 'Timer Active' : 'Load Timer'}</span>
        </button>
        <button className="btnGhost sm" onClick={() => onOpenDrawer(problem)}>
          <FileCode2 size={14} />
          <span>Notes</span>
        </button>
        <button
          className={`btnToggle ${isDone ? 'done' : ''}`}
          onClick={() =>
            onUpdateProblem(problem, {
              status: isDone ? 'Not Started' : 'Done',
              solvedDate: isDone ? '' : todayDate
            })
          }
        >
          <CheckCircle2 size={14} />
          <span>{isDone ? 'Solved' : 'Mark Done'}</span>
        </button>
      </div>
    </div>
  );
}

function CompactProblemRow({
  problem,
  todayDate,
  onFocus,
  onUpdateProblem,
  onOpenDrawer
}) {
  const isDone = problem.progress?.status === 'Done';
  return (
    <div className="compactRow">
      <div className="compactInfo" onClick={() => onOpenDrawer(problem)}>
        <div className="compactTitle">
          <span className="probNum">#{problem.problemNumber}</span>
          <strong>{problem.problemName}</strong>
        </div>
        <div className="compactSub">
          <span className={`diffText ${problem.difficulty.toLowerCase()}`}>
            {problem.difficulty}
          </span>
          <span>· LC {problem.lcNumber}</span>
          <span>· {problem.plannedDate}</span>
        </div>
      </div>
      <div className="compactBtns">
        <a
          className="iconBtn sm"
          href={getLeetCodeUrl(problem.problemName, problem.lcNumber)}
          target="_blank"
          rel="noreferrer"
          title="Open on LeetCode"
        >
          <ExternalLink size={14} />
        </a>
        <button className="iconBtn sm" onClick={onFocus} title="Load in Solve Timer">
          <Play size={14} />
        </button>
        <button
          className={`iconBtn sm ${isDone ? 'done' : ''}`}
          onClick={() =>
            onUpdateProblem(problem, {
              status: isDone ? 'Not Started' : 'Done',
              solvedDate: isDone ? '' : todayDate
            })
          }
          title={isDone ? 'Mark Not Started' : 'Mark Solved'}
        >
          <CheckCircle2 size={14} />
        </button>
      </div>
    </div>
  );
}
