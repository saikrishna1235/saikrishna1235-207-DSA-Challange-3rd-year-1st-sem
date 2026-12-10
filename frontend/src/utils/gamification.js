import { getLocalIsoDate, shiftIsoDate } from './leetcode.js';

export const DIFFICULTY_XP = {
  Easy: 50,
  Medium: 100,
  Hard: 180
};

export const RANKS = [
  { name: 'Bronze Initiate', minXp: 0, color: '#cd7f32' },
  { name: 'Silver Explorer', minXp: 500, color: '#94a3b8' },
  { name: 'Gold Tactician', minXp: 1500, color: '#f59e0b' },
  { name: 'Platinum Architect', minXp: 3500, color: '#38bdf8' },
  { name: 'Diamond Strategist', minXp: 7000, color: '#a855f7' },
  { name: 'Grandmaster Coder', minXp: 12000, color: '#f43f5e' }
];

export function normalizeCurriculum(rawList) {
  const sessionCounters = {};
  return rawList.map((item) => {
    const sessionNumber = Number(item.session ?? item.sessionNumber ?? 1);
    sessionCounters[sessionNumber] = (sessionCounters[sessionNumber] || 0) + 1;
    return {
      problemNumber: Number(item.problemNo ?? item.problemNumber),
      sessionNumber,
      sessionProblemNumber: item.sessionProblemNumber || sessionCounters[sessionNumber],
      sessionTopic: item.topic ?? item.sessionTopic ?? '',
      difficulty: item.difficulty ?? 'Medium',
      lcNumber: Number(item.lc ?? item.lcNumber ?? 0),
      problemName: item.name ?? item.problemName ?? '',
      plannedDate: item.date ?? item.plannedDate ?? '',
      progress: item.progress || {
        status: 'Not Started',
        notes: '',
        approach: '',
        timeComplexity: '',
        spaceComplexity: '',
        codeSnippet: '',
        language: 'cpp',
        timeTaken: '',
        solveSeconds: 0,
        confidence: 3,
        revisionNeeded: 'No',
        solvedDate: '',
        completedAt: null,
        nextReviewAt: null
      }
    };
  });
}

export function getRankForXp(xp) {
  let current = RANKS[0];
  let next = RANKS[1] || null;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].minXp) {
      current = RANKS[i];
      next = RANKS[i + 1] || null;
    }
  }
  const span = next ? next.minXp - current.minXp : 1;
  const progressPct = next
    ? Math.min(100, Math.max(0, ((xp - current.minXp) / span) * 100))
    : 100;
  return {
    name: current.name,
    color: current.color,
    minXp: current.minXp,
    nextRank: next ? { name: next.name, minXp: next.minXp, xpNeeded: next.minXp - xp } : null,
    progressPct: Math.round(progressPct)
  };
}

function getSolvedDate(progress) {
  if (!progress || progress.status !== 'Done') return '';
  if (progress.solvedDate && /^\d{4}-\d{2}-\d{2}$/.test(progress.solvedDate)) {
    return progress.solvedDate;
  }
  const ts = progress.completedAt || progress.updatedAt;
  if (ts) {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  return '';
}

export function computeClientStats(problems, user = {}, referenceDate = getLocalIsoDate()) {
  const sessionProgress = {};
  const difficultyProgress = {
    Easy: { total: 0, done: 0 },
    Medium: { total: 0, done: 0 },
    Hard: { total: 0, done: 0 }
  };

  let completedCount = 0;
  let inProgressCount = 0;
  let baseXp = 0;
  let revisionBonusXp = 0;
  let notesCount = 0;
  let fastSolveCount = 0;
  let revisionDoneCount = 0;

  const solvedDates = [];
  const solvedByDate = {};
  const xpByDate = {};
  const plannedByDate = {};
  const revisionQueue = [];

  for (const prob of problems) {
    const prog = prob.progress || { status: 'Not Started' };
    const status = prog.status || 'Not Started';

    sessionProgress[prob.sessionNumber] ??= {
      topic: prob.sessionTopic,
      total: 0,
      done: 0,
      inProgress: 0
    };
    sessionProgress[prob.sessionNumber].total += 1;

    if (difficultyProgress[prob.difficulty]) {
      difficultyProgress[prob.difficulty].total += 1;
    }

    if (prob.plannedDate) {
      plannedByDate[prob.plannedDate] = (plannedByDate[prob.plannedDate] || 0) + 1;
    }

    if (status === 'In Progress') {
      inProgressCount += 1;
      sessionProgress[prob.sessionNumber].inProgress += 1;
    }

    if ((prog.notes && prog.notes.trim()) || (prog.approach && prog.approach.trim())) {
      notesCount += 1;
    }

    if (prog.revisionNeeded === 'Done') {
      revisionDoneCount += 1;
      revisionBonusXp += 25;
    }

    const needsReview =
      prog.revisionNeeded === 'Needed' ||
      (prog.nextReviewAt &&
        String(prog.nextReviewAt).slice(0, 10) <= referenceDate &&
        status === 'Done');

    if (needsReview) {
      revisionQueue.push({
        problemNumber: prob.problemNumber,
        problemName: prob.problemName,
        lcNumber: prob.lcNumber,
        difficulty: prob.difficulty,
        sessionNumber: prob.sessionNumber,
        sessionTopic: prob.sessionTopic,
        confidence: prog.confidence ?? 3,
        revisionNeeded: prog.revisionNeeded || 'No',
        nextReviewAt: prog.nextReviewAt || null,
        approach: prog.approach || ''
      });
    }

    if (status === 'Done') {
      completedCount += 1;
      sessionProgress[prob.sessionNumber].done += 1;
      if (difficultyProgress[prob.difficulty]) {
        difficultyProgress[prob.difficulty].done += 1;
      }

      const xpVal = DIFFICULTY_XP[prob.difficulty] || 75;
      baseXp += xpVal;

      const sDate = getSolvedDate(prog);
      if (sDate) {
        solvedDates.push(sDate);
        solvedByDate[sDate] = (solvedByDate[sDate] || 0) + 1;
        xpByDate[sDate] = (xpByDate[sDate] || 0) + xpVal;
      }

      if (prog.solveSeconds > 0 && prog.solveSeconds <= 1200) {
        fastSolveCount += 1;
      }
    }
  }

  const freezeDates = Array.isArray(user.freezeDates) ? user.freezeDates : [];
  const solvedSet = new Set(solvedDates);
  const freezeSet = new Set(freezeDates);
  const activeSet = new Set([...solvedSet, ...freezeSet]);

  const sortedActive = [...activeSet].sort();
  let longestStreak = 0;
  let run = 0;
  let prev = null;
  for (const d of sortedActive) {
    run = prev && shiftIsoDate(prev, 1) === d ? run + 1 : 1;
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  let cursor = activeSet.has(referenceDate) ? referenceDate : shiftIsoDate(referenceDate, -1);
  let currentStreak = 0;
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  const totalXp = baseXp + revisionBonusXp + currentStreak * 15;
  const rank = getRankForXp(totalXp);

  const completedSessionsCount = Object.values(sessionProgress).filter(
    (s) => s.total > 0 && s.done === s.total
  ).length;

  const bestStreak = Math.max(currentStreak, longestStreak);
  const badgeDefs = [
    { id: 'first_blood', title: 'First Blood', description: 'Solve your very first DSA problem', icon: 'zap', target: 1, value: completedCount },
    { id: 'warming_up', title: 'Warming Up', description: 'Maintain a 3-day coding streak', icon: 'flame', target: 3, value: bestStreak },
    { id: 'week_warrior', title: 'Week Warrior', description: 'Reach a 7-day daily streak', icon: 'flame', target: 7, value: bestStreak },
    { id: 'unstoppable', title: 'Unstoppable', description: 'Reach a 14-day daily streak', icon: 'award', target: 14, value: bestStreak },
    { id: 'iron_discipline', title: 'Iron Discipline', description: 'Reach a 30-day daily streak', icon: 'crown', target: 30, value: bestStreak },
    { id: 'quarter_century', title: 'Quarter Century', description: 'Complete 25 problems from the curriculum', icon: 'target', target: 25, value: completedCount },
    { id: 'halfway_hero', title: 'Halfway Hero', description: 'Complete 104 of 207 problems (50%)', icon: 'shield', target: 104, value: completedCount },
    { id: 'club_207', title: '207 Finisher', description: 'Conquer every single problem in the 207-problem challenge', icon: 'trophy', target: 207, value: completedCount },
    { id: 'hard_hitter', title: 'Hard Hitter', description: 'Solve 10 Hard-difficulty problems', icon: 'sword', target: 10, value: difficultyProgress.Hard.done },
    { id: 'note_taker', title: 'Pattern Architect', description: 'Document approach or notes for 10 problems', icon: 'book', target: 10, value: notesCount },
    { id: 'session_master', title: 'Session Master', description: 'Achieve 100% completion on any topic session', icon: 'layers', target: 1, value: completedSessionsCount },
    { id: 'speed_demon', title: 'Speed Demon', description: 'Solve a problem in under 20 minutes using the timer', icon: 'timer', target: 1, value: fastSolveCount },
    { id: 'spaced_master', title: 'Memory Lock', description: 'Complete 5 spaced-repetition revisions', icon: 'repeat', target: 5, value: revisionDoneCount }
  ];

  const badges = badgeDefs.map((b) => ({
    ...b,
    unlocked: b.value >= b.target,
    progressPct: Math.min(100, Math.round((b.value / b.target) * 100))
  }));

  const allDatesSet = new Set([
    ...Object.keys(plannedByDate),
    ...Object.keys(solvedByDate),
    ...freezeDates
  ]);

  const heatmap = [...allDatesSet].sort().map((date) => ({
    date,
    planned: plannedByDate[date] || 0,
    solved: solvedByDate[date] || 0,
    xp: xpByDate[date] || 0,
    isFreeze: freezeDates.includes(date)
  }));

  const scheduledToday = problems.filter((p) => p.plannedDate === referenceDate);
  const backlog = problems
    .filter((p) => p.plannedDate && p.plannedDate < referenceDate && p.progress?.status !== 'Done')
    .slice(0, 5);

  const dailyGoal = user.dailyGoal || 2;
  const todaySolved = solvedByDate[referenceDate] || 0;

  return {
    total: problems.length,
    completed: completedCount,
    remaining: problems.length - completedCount,
    inProgress: inProgressCount,
    progress: problems.length ? (completedCount / problems.length) * 100 : 0,
    sessionProgress,
    difficultyProgress,
    xp: totalXp,
    rank,
    streak: {
      current: currentStreak,
      longest: longestStreak,
      activeDays: solvedSet.size,
      todaySolved,
      dailyGoal,
      dailyGoalMet: todaySolved >= dailyGoal,
      freezesLeft: user.streakFreezes ?? 2,
      freezeDates,
      yesterdayMissed: !activeSet.has(shiftIsoDate(referenceDate, -1)) && sortedActive.length > 0
    },
    badges,
    badgesUnlocked: badges.filter((b) => b.unlocked).length,
    heatmap,
    revisionQueue,
    todayChallenge: {
      date: referenceDate,
      scheduled: scheduledToday,
      backlog
    }
  };
}

export function buildSeededDemoProgress(problems, referenceDate = getLocalIsoDate()) {
  const demoMap = {};
  // Pre-seed a realistic 6-day streak leading up to yesterday so Today's challenge is open!
  const recentIndices = [0, 1, 2, 3, 4, 5, 6, 7, 15, 16, 29, 44];
  recentIndices.forEach((idx, i) => {
    const prob = problems[idx];
    if (!prob) return;
    const daysAgo = (i % 6) + 1;
    const solvedDate = shiftIsoDate(referenceDate, -daysAgo);
    demoMap[prob.problemNumber] = {
      status: 'Done',
      approach: 'Optimal pattern with clean edge-case handling',
      notes: 'Reviewed time & space trade-offs.',
      timeComplexity: 'O(n)',
      spaceComplexity: 'O(n)',
      language: 'cpp',
      codeSnippet: '',
      timeTaken: '16m',
      solveSeconds: 960,
      confidence: i % 3 === 0 ? 3 : 5,
      revisionNeeded: i % 4 === 0 ? 'Needed' : 'No',
      solvedDate,
      completedAt: `${solvedDate}T18:30:00.000Z`,
      nextReviewAt: null
    };
  });

  // Mark one problem as In Progress
  const inProg = problems[148];
  if (inProg) {
    demoMap[inProg.problemNumber] = {
      status: 'In Progress',
      approach: '2D DP table: dp[i][j] checks prefix match',
      notes: 'Working on 1D space optimization.',
      timeComplexity: 'O(m * n)',
      spaceComplexity: 'O(n)',
      language: 'cpp',
      codeSnippet: '',
      timeTaken: '12m',
      solveSeconds: 720,
      confidence: 3,
      revisionNeeded: 'No',
      solvedDate: '',
      completedAt: null,
      nextReviewAt: null
    };
  }
  return demoMap;
}
