import { Router } from 'express';
import Problem from '../models/Problem.js';
import Progress from '../models/Progress.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const DEFAULT_PROGRESS = {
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
};

// Public read-only curriculum endpoint for Guest / Demo / Challenge Explorer
router.get('/curriculum', async (req, res) => {
  try {
    const ps = await Problem.find().sort({ problemNumber: 1 }).lean();
    res.json(ps.map((p) => ({ ...p, progress: { ...DEFAULT_PROGRESS } })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/', requireAuth, async (req, res) => {
  try {
    const [ps, pr] = await Promise.all([
      Problem.find().sort({ problemNumber: 1 }).lean(),
      Progress.find({ userId: req.user.id }).lean()
    ]);
    const m = new Map(pr.map((x) => [x.problemNumber, x]));
    res.json(
      ps.map((x) => ({
        ...x,
        progress: { ...DEFAULT_PROGRESS, ...(m.get(x.problemNumber) || {}) }
      }))
    );
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/:n/progress', requireAuth, async (req, res) => {
  try {
    const n = Number(req.params.n);
    const b = req.body || {};

    if (!Number.isFinite(n)) {
      return res.status(400).json({ error: 'Invalid problem number' });
    }
    if (!['Not Started', 'In Progress', 'Done'].includes(b.status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const existing = await Progress.findOne({ userId: req.user.id, problemNumber: n }).lean();

    const isDone = b.status === 'Done';
    const validLanguage = ['cpp', 'java', 'python', 'javascript'].includes(b.language)
      ? b.language
      : existing?.language || 'cpp';
    const validRevision = ['No', 'Needed', 'Done'].includes(b.revisionNeeded)
      ? b.revisionNeeded
      : existing?.revisionNeeded || 'No';

    let solvedDate = existing?.solvedDate || '';
    let completedAt = existing?.completedAt || null;

    if (isDone) {
      if (typeof b.solvedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.solvedDate)) {
        solvedDate = b.solvedDate;
      } else if (!solvedDate) {
        solvedDate = new Date().toISOString().slice(0, 10);
      }
      if (!completedAt) {
        completedAt = new Date();
      }
    } else {
      solvedDate = '';
      completedAt = null;
    }

    let nextReviewAt = existing?.nextReviewAt || null;
    if (b.nextReviewAt === null) {
      nextReviewAt = null;
    } else if (b.nextReviewAt) {
      const parsed = new Date(b.nextReviewAt);
      if (!Number.isNaN(parsed.getTime())) nextReviewAt = parsed;
    }

    const confidenceNum = Number(b.confidence);
    const confidence =
      Number.isFinite(confidenceNum) && confidenceNum >= 1 && confidenceNum <= 5
        ? Math.round(confidenceNum)
        : existing?.confidence ?? 3;

    const solveSecondsNum = Number(b.solveSeconds);
    const solveSeconds =
      Number.isFinite(solveSecondsNum) && solveSecondsNum >= 0
        ? Math.round(solveSecondsNum)
        : existing?.solveSeconds ?? 0;

    const updateDoc = {
      status: b.status,
      notes: b.notes !== undefined ? String(b.notes) : existing?.notes || '',
      approach: b.approach !== undefined ? String(b.approach) : existing?.approach || '',
      timeComplexity:
        b.timeComplexity !== undefined
          ? String(b.timeComplexity)
          : existing?.timeComplexity || '',
      spaceComplexity:
        b.spaceComplexity !== undefined
          ? String(b.spaceComplexity)
          : existing?.spaceComplexity || '',
      codeSnippet:
        b.codeSnippet !== undefined ? String(b.codeSnippet) : existing?.codeSnippet || '',
      language: validLanguage,
      timeTaken: b.timeTaken !== undefined ? String(b.timeTaken) : existing?.timeTaken || '',
      solveSeconds,
      confidence,
      revisionNeeded: validRevision,
      solvedDate,
      completedAt,
      nextReviewAt
    };

    const p = await Progress.findOneAndUpdate(
      { userId: req.user.id, problemNumber: n },
      { $set: updateDoc },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json(p);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
