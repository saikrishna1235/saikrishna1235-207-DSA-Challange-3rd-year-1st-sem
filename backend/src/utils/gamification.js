/**
 * Gamification, streak, XP, rank, badge, and heatmap engine.
 * Works identically on persisted MongoDB records and empty/new user profiles.
 */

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

export function formatIsoDate(date) {
  return date.toISOString().slice(0, 10);
}

export function shiftIsoDate(isoDate, deltaDays) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatIsoDate(d);
}

export function getProblemSolvedDate(progress) {
  if (!progress || progress.status !== 'Done') return '';
  if (progress.solvedDate && /^\d{4}-\d{2}-\d{2}$/.test(progress.solvedDate)) {
    return progress.solvedDate;
  }
  const ts = progress.completedAt || progress.updatedAt;
  if (ts) {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) return formatIsoDate(d);
  }
  return '';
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

export function computeStreaks(solvedDates, freezeDates, referenceDate) {
  const solvedSet = new Set(solvedDates.filter(Boolean));
  const freezeSet = new Set((freezeDates || []).filter(Boolean));
  const activeSet = new Set([...solvedSet, ...freezeSet]);

  // Longest streak across all active dates (sorted ascending)
  const sortedActive = [...activeSet].sort();
  let longestStreak = 0;
  let running = 0;
  let prev = null;
  for (const d of sortedActive) {
    if (prev && shiftIsoDate(prev, 1) === d) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prev = d;
  }

  // Current streak: check today; if not solved/frozen today, start from yesterday
  let cursor = activeSet.has(referenceDate)
    ? referenceDate
    : shiftIsoDate(referenceDate, -1);

  let currentStreak = 0;
  while (activeSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftIsoDate(cursor, -1);
  }

  return {
    currentStreak,
    longestStreak,
    activeDaysCount: solvedSet.size,
    solvedToday: solvedSet.has(referenceDate),
    yesterdayMissed: !activeSet.has(shiftIsoDate(referenceDate, -1)) && sortedActive.length > 0
  };
}

export function computeBadges({
  completedCount,
  currentStreak,
  longestStreak,
  hardSolved,
  notesCount,
  completedSessionsCount,
  fastSolveCount,
  revisionDoneCount
}) {
  const bestStreak = Math.max(currentStreak, longestStreak);
  const defs = [
    {
      id: 'first_blood',
      title: 'First Blood',
      description: 'Solve your very first DSA problem',
      icon: 'zap',
      target: 1,
      value: completedCount
    },
    {
      id: 'warming_up',
      title: 'Warming Up',
      description: 'Maintain a 3-day coding streak',
      icon: 'flame',
      target: 3,
      value: bestStreak
    },
    {
      id: 'week_warrior',
      title: 'Week Warrior',
      description: 'Reach a 7-day daily streak',
      icon: 'flame',
      target: 7,
      value: bestStreak
    },
    {
      id: 'unstoppable',
      title: 'Unstoppable',
      description: 'Reach a 14-day daily streak',
      icon: 'award',
      target: 14,
      value: bestStreak
    },
    {
      id: 'iron_discipline',
      title: 'Iron Discipline',
      description: 'Reach a 30-day daily streak',
      icon: 'crown',
      target: 30,
      value: bestStreak
    },
    {
      id: 'quarter_century',
      title: 'Quarter Century',
      description: 'Complete 25 problems from the curriculum',
      icon: 'target',
      target: 25,
      value: completedCount
    },
    {
      id: 'halfway_hero',
      title: 'Halfway Hero',
      description: 'Complete 104 of 207 problems (50%)',
      icon: 'shield',
      target: 104,
      value: completedCount
    },
    {
      id: 'club_207',
      title: '207 Finisher',
      description: 'Conquer every single problem in the 207-problem challenge',
      icon: 'trophy',
      target: 207,
      value: completedCount
    },
    {
      id: 'hard_hitter',
      title: 'Hard Hitter',
      description: 'Solve 10 Hard-difficulty problems',
      icon: 'sword',
      target: 10,
      value: hardSolved
    },
    {
      id: 'note_taker',
      title: 'Pattern Architect',
      description: 'Document approach or notes for 10 problems',
      icon: 'book',
      target: 10,
      value: notesCount
    },
    {
      id: 'session_master',
      title: 'Session Master',
      description: 'Achieve 100% completion on any topic session',
      icon: 'layers',
      target: 1,
      value: completedSessionsCount
    },
    {
      id: 'speed_demon',
      title: 'Speed Demon',
      description: 'Solve a problem in under 20 minutes using the timer',
      icon: 'timer',
      target: 1,
      value: fastSolveCount
    },
    {
      id: 'spaced_master',
      title: 'Memory Lock',
      description: 'Complete 5 spaced-repetition revisions',
      icon: 'repeat',
      target: 5,
      value: revisionDoneCount
    }
  ];

  return defs.map((b) => ({
    ...b,
    unlocked: b.value >= b.target,
    progressPct: Math.min(100, Math.round((b.value / b.target) * 100))
  }));
}

export function computeChallengeStats(
  problems,
  progressList,
  user = {},
  referenceDate = formatIsoDate(new Date())
) {
  const progressMap = new Map(progressList.map((p) => [p.problemNumber, p]));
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
    const prog = progressMap.get(prob.problemNumber);
    const status = prog?.status || 'Not Started';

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

    if (prog && ((prog.notes && prog.notes.trim()) || (prog.approach && prog.approach.trim()))) {
      notesCount += 1;
    }

    if (prog?.revisionNeeded === 'Done') {
      revisionDoneCount += 1;
      revisionBonusXp += 25;
    }

    const needsReview =
      prog?.revisionNeeded === 'Needed' ||
      (prog?.nextReviewAt && formatIsoDate(new Date(prog.nextReviewAt)) <= referenceDate && status === 'Done');

    if (needsReview) {
      revisionQueue.push({
        problemNumber: prob.problemNumber,
        problemName: prob.problemName,
        lcNumber: prob.lcNumber,
        difficulty: prob.difficulty,
        sessionNumber: prob.sessionNumber,
        sessionTopic: prob.sessionTopic,
        confidence: prog?.confidence ?? 3,
        revisionNeeded: prog?.revisionNeeded || 'No',
        nextReviewAt: prog?.nextReviewAt || null,
        approach: prog?.approach || ''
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

      const sDate = getProblemSolvedDate(prog);
      if (sDate) {
        solvedDates.push(sDate);
        solvedByDate[sDate] = (solvedByDate[sDate] || 0) + 1;
        xpByDate[sDate] = (xpByDate[sDate] || 0) + xpVal;
      }

      if (prog?.solveSeconds > 0 && prog.solveSeconds <= 1200) {
        fastSolveCount += 1;
      }
    }
  }

  const freezeDates = Array.isArray(user.freezeDates) ? user.freezeDates : [];
  const streakInfo = computeStreaks(solvedDates, freezeDates, referenceDate);
  const streakBonusXp = streakInfo.currentStreak * 15;
  const totalXp = baseXp + revisionBonusXp + streakBonusXp;
  const rank = getRankForXp(totalXp);

  const completedSessionsCount = Object.values(sessionProgress).filter(
    (s) => s.total > 0 && s.done === s.total
  ).length;

  const badges = computeBadges({
    completedCount,
    currentStreak: streakInfo.currentStreak,
    longestStreak: streakInfo.longestStreak,
    hardSolved: difficultyProgress.Hard.done,
    notesCount,
    completedSessionsCount,
    fastSolveCount,
    revisionDoneCount
  });

  // Build 92-day heatmap from curriculum dates + any active dates
  const allDatesSet = new Set([
    ...Object.keys(plannedByDate),
    ...Object.keys(solvedByDate),
    ...freezeDates
  ]);
  const heatmap = [...allDatesSet]
    .sort()
    .map((date) => ({
      date,
      planned: plannedByDate[date] || 0,
      solved: solvedByDate[date] || 0,
      xp: xpByDate[date] || 0,
      isFreeze: freezeDates.includes(date)
    }));

  // Today's scheduled problems + fallback next unsolved problems
  const scheduledToday = problems
    .filter((p) => p.plannedDate === referenceDate)
    .map((p) => ({
      ...p,
      progress: progressMap.get(p.problemNumber) || { status: 'Not Started' }
    }));

  const backlog = problems
    .filter(
      (p) =>
        p.plannedDate &&
        p.plannedDate < referenceDate &&
        (progressMap.get(p.problemNumber)?.status || 'Not Started') !== 'Done'
    )
    .slice(0, 5)
    .map((p) => ({
      ...p,
      progress: progressMap.get(p.problemNumber) || { status: 'Not Started' }
    }));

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
      current: streakInfo.currentStreak,
      longest: streakInfo.longestStreak,
      activeDays: streakInfo.activeDaysCount,
      todaySolved,
      dailyGoal,
      dailyGoalMet: todaySolved >= dailyGoal,
      freezesLeft: user.streakFreezes ?? 2,
      freezeDates,
      yesterdayMissed: streakInfo.yesterdayMissed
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
