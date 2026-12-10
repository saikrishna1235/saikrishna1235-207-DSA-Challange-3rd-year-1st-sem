import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStreaks,
  computeChallengeStats,
  getRankForXp
} from '../src/utils/gamification.js';

test('computeStreaks handles active streak through today and streak freezes', () => {
  const res = computeStreaks(
    ['2026-12-08', '2026-12-10'],
    ['2026-12-09'],
    '2026-12-10'
  );
  assert.equal(res.currentStreak, 3);
  assert.equal(res.longestStreak, 3);
  assert.equal(res.activeDaysCount, 2);
  assert.equal(res.solvedToday, true);
});

test('computeStreaks preserves streak from yesterday when today is not solved yet', () => {
  const res = computeStreaks(
    ['2026-12-07', '2026-12-08', '2026-12-09'],
    [],
    '2026-12-10'
  );
  assert.equal(res.currentStreak, 3);
  assert.equal(res.solvedToday, false);
});

test('computeStreaks breaks current streak if yesterday and today are missed', () => {
  const res = computeStreaks(
    ['2026-12-05', '2026-12-06', '2026-12-07'],
    [],
    '2026-12-10'
  );
  assert.equal(res.currentStreak, 0);
  assert.equal(res.longestStreak, 3);
});

test('getRankForXp computes rank tier and next rank progression', () => {
  const r1 = getRankForXp(0);
  assert.equal(r1.name, 'Bronze Initiate');
  assert.equal(r1.nextRank.name, 'Silver Explorer');

  const r2 = getRankForXp(1650);
  assert.equal(r2.name, 'Gold Tactician');
  assert.equal(r2.nextRank.name, 'Platinum Architect');
});

test('computeChallengeStats aggregates XP, difficulty, heatmap, and revision queue', () => {
  const problems = [
    { problemNumber: 1, sessionNumber: 1, sessionTopic: 'Arrays', difficulty: 'Easy', lcNumber: 1, problemName: 'Two Sum', plannedDate: '2026-12-09' },
    { problemNumber: 2, sessionNumber: 1, sessionTopic: 'Arrays', difficulty: 'Hard', lcNumber: 42, problemName: 'Trapping Rain Water', plannedDate: '2026-12-10' },
    { problemNumber: 3, sessionNumber: 2, sessionTopic: 'DP', difficulty: 'Medium', lcNumber: 198, problemName: 'House Robber', plannedDate: '2026-12-10' }
  ];

  const progress = [
    {
      problemNumber: 1,
      status: 'Done',
      solvedDate: '2026-12-09',
      notes: 'Hash map O(n)',
      revisionNeeded: 'Needed',
      solveSeconds: 600
    },
    {
      problemNumber: 2,
      status: 'Done',
      solvedDate: '2026-12-10',
      approach: 'Two pointers',
      revisionNeeded: 'Done',
      solveSeconds: 900
    }
  ];

  const stats = computeChallengeStats(problems, progress, { dailyGoal: 2, streakFreezes: 1 }, '2026-12-10');
  assert.equal(stats.total, 3);
  assert.equal(stats.completed, 2);
  assert.equal(stats.remaining, 1);
  // Easy (50) + Hard (180) + revisionDone (25) + 2-day streak * 15 (30) = 285
  assert.equal(stats.xp, 285);
  assert.equal(stats.streak.current, 2);
  assert.equal(stats.streak.todaySolved, 1);
  assert.equal(stats.revisionQueue.length, 1);
  assert.equal(stats.revisionQueue[0].problemNumber, 1);
  assert.equal(stats.todayChallenge.scheduled.length, 2);
  assert.equal(stats.difficultyProgress.Hard.done, 1);
});
