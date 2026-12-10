import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const cookieOpts = () => {
  const isSecure = process.env.COOKIE_SECURE === 'true';
  return {
    httpOnly: true,
    sameSite: isSecure ? 'none' : 'lax',
    secure: isSecure,
    maxAge: 604800000
  };
};

function sanitizeUser(user) {
  const fallbackName = (user.email || 'challenger').split('@')[0];
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role || 'user',
    displayName: user.displayName || fallbackName,
    avatarColor: user.avatarColor || '#6366f1',
    bio: user.bio || '',
    dailyGoal: user.dailyGoal || 2,
    streakFreezes: user.streakFreezes ?? 2,
    freezeDates: user.freezeDates || [],
    showOnLeaderboard: user.showOnLeaderboard !== false
  };
}

function issueSessionCookie(res, user) {
  const token = jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  res.cookie('dsa_token', token, cookieOpts());
}

router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName } = req.body || {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 12);
    const cleanName = String(displayName || '').trim().slice(0, 40);
    const user = await User.create({
      email: normalizedEmail,
      passwordHash,
      role: 'user',
      displayName: cleanName || normalizedEmail.split('@')[0],
      streakFreezes: 2
    });

    issueSessionCookie(res, user);
    res.status(201).json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    issueSessionCookie(res, user);
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/logout', (req, res) => {
  const isSecure = process.env.COOKIE_SECURE === 'true';
  res
    .clearCookie('dsa_token', {
      httpOnly: true,
      sameSite: isSecure ? 'none' : 'lax',
      secure: isSecure
    })
    .json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) return res.status(401).json({ error: 'User not found' });
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.put('/profile', requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const updates = {};

    if (typeof body.displayName === 'string') {
      updates.displayName = body.displayName.trim().slice(0, 40);
    }
    if (typeof body.bio === 'string') {
      updates.bio = body.bio.trim().slice(0, 240);
    }
    if (typeof body.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(body.avatarColor)) {
      updates.avatarColor = body.avatarColor;
    }
    if (body.dailyGoal !== undefined) {
      const goal = Number(body.dailyGoal);
      if (Number.isFinite(goal) && goal >= 1 && goal <= 15) {
        updates.dailyGoal = Math.round(goal);
      }
    }
    if (typeof body.showOnLeaderboard === 'boolean') {
      updates.showOnLeaderboard = body.showOnLeaderboard;
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true }
    ).lean();

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/freeze', requireAuth, async (req, res) => {
  try {
    const date = String(req.body?.date || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Invalid date format (expected YYYY-MM-DD)' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const freezesLeft = user.streakFreezes ?? 2;
    if (freezesLeft <= 0) {
      return res.status(400).json({ error: 'No streak freezes remaining' });
    }

    const freezeDates = user.freezeDates || [];
    if (freezeDates.includes(date)) {
      return res.status(400).json({ error: 'This date is already protected by a freeze' });
    }

    user.streakFreezes = freezesLeft - 1;
    user.freezeDates = [...freezeDates, date];
    await user.save();

    res.json({ user: sanitizeUser(user) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
