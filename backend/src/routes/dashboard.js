import { Router } from 'express';
import Problem from '../models/Problem.js';
import Progress from '../models/Progress.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { computeChallengeStats, formatIsoDate } from '../utils/gamification.js';

const router = Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const queryDate = String(req.query?.date || '').trim();
    const referenceDate = /^\d{4}-\d{2}-\d{2}$/.test(queryDate)
      ? queryDate
      : formatIsoDate(new Date());

    const [ps, pr, user] = await Promise.all([
      Problem.find().sort({ problemNumber: 1 }).lean(),
      Progress.find({ userId: req.user.id }).lean(),
      User.findById(req.user.id).lean()
    ]);

    const stats = computeChallengeStats(ps, pr, user || {}, referenceDate);
    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
