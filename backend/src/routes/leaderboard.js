import { Router } from 'express';
import Problem from '../models/Problem.js';
import Progress from '../models/Progress.js';
import User from '../models/User.js';
import { computeChallengeStats, formatIsoDate } from '../utils/gamification.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const queryDate = String(req.query?.date || '').trim();
    const referenceDate = /^\d{4}-\d{2}-\d{2}$/.test(queryDate)
      ? queryDate
      : formatIsoDate(new Date());

    const [problems, users, allProgress] = await Promise.all([
      Problem.find().lean(),
      User.find({ showOnLeaderboard: { $ne: false } })
        .select('_id email displayName avatarColor bio dailyGoal streakFreezes freezeDates showOnLeaderboard')
        .lean(),
      Progress.find({ status: 'Done' }).lean()
    ]);

    const progressByUser = new Map();
    for (const p of allProgress) {
      const uid = p.userId.toString();
      if (!progressByUser.has(uid)) progressByUser.set(uid, []);
      progressByUser.get(uid).push(p);
    }

    const entries = users
      .map((u) => {
        const uid = u._id.toString();
        const userProg = progressByUser.get(uid) || [];
        const stats = computeChallengeStats(problems, userProg, u, referenceDate);
        const fallbackName = (u.email || 'challenger').split('@')[0];
        return {
          id: uid,
          displayName: u.displayName || fallbackName,
          avatarColor: u.avatarColor || '#6366f1',
          bio: u.bio || '',
          completed: stats.completed,
          total: stats.total,
          progressPct: Math.round(stats.progress),
          xp: stats.xp,
          rank: stats.rank,
          currentStreak: stats.streak.current,
          longestStreak: stats.streak.longest,
          badgesUnlocked: stats.badgesUnlocked
        };
      })
      .sort((a, b) => b.xp - a.xp || b.completed - a.completed || b.currentStreak - a.currentStreak)
      .slice(0, 50)
      .map((entry, idx) => ({ ...entry, position: idx + 1 }));

    res.json({
      totalProblems: problems.length,
      totalChallengers: users.length,
      totalSolves: allProgress.length,
      entries
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
