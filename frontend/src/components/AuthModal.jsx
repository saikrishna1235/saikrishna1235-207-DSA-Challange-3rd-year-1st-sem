import React, { useState } from 'react';
import { X, LogIn, UserPlus, Save } from 'lucide-react';
import { apiFetch } from '../utils/api.js';

const AVATAR_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#8b5cf6'];

export function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { email, password, displayName };
      const res = await apiFetch(path, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      onSuccess(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className="modalCard" onClick={(e) => e.stopPropagation()}>
        <div className="modalHeader">
          <div className="brandRow">
            <div className="brandLogo sm">207</div>
            <div>
              <h3>{mode === 'login' ? 'Sign In to DSA Arena' : 'Join the 207-Problem Challenge'}</h3>
              <p>
                {mode === 'login'
                  ? 'Sync your streaks, solution notes, and XP across devices'
                  : 'Create your challenger profile and start tracking daily streaks'}
              </p>
            </div>
          </div>
          <button className="iconBtn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <div className="segmented full">
          <button
            type="button"
            className={mode === 'login' ? 'active' : ''}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'active' : ''}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create Account
          </button>
        </div>

        <form className="modalForm" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label className="field">
              <span>Display Name</span>
              <input
                type="text"
                placeholder="e.g. Sai Krishna"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </label>
          )}

          <label className="field">
            <span>Email Address</span>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {error && <div className="errorBanner">{error}</div>}

          <button type="submit" className="btnPrimary full" disabled={busy}>
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            <span>
              {busy
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Challenger Account'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProfileModal({ user, onClose, onSaved }) {
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [dailyGoal, setDailyGoal] = useState(user?.dailyGoal || 2);
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || '#6366f1');
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(
    user?.showOnLeaderboard !== false
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          displayName,
          bio,
          dailyGoal: Number(dailyGoal),
          avatarColor,
          showOnLeaderboard
        })
      });
      onSaved(res.user);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className="modalCard" onClick={(e) => e.stopPropagation()}>
        <div className="modalHeader">
          <div>
            <h3>Challenger Settings</h3>
            <p>Customize your daily target and public leaderboard presence</p>
          </div>
          <button className="iconBtn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form className="modalForm" onSubmit={handleSave}>
          <label className="field">
            <span>Display Name</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={40}
              required
            />
          </label>

          <label className="field">
            <span>Tagline / Bio</span>
            <input
              type="text"
              placeholder="e.g. 3rd Year CSE · Targeting FAANG"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={240}
            />
          </label>

          <label className="field">
            <span>Daily Solve Goal (problems/day)</span>
            <input
              type="number"
              min={1}
              max={15}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
            />
          </label>

          <div className="field">
            <span>Avatar Accent Color</span>
            <div className="colorRow">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`colorSwatch ${avatarColor === c ? 'selected' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setAvatarColor(c)}
                />
              ))}
            </div>
          </div>

          <label className="checkboxRow">
            <input
              type="checkbox"
              checked={showOnLeaderboard}
              onChange={(e) => setShowOnLeaderboard(e.target.checked)}
            />
            <span>Show my XP & streak on the public Arena Leaderboard</span>
          </label>

          {error && <div className="errorBanner">{error}</div>}

          <button type="submit" className="btnPrimary full" disabled={busy}>
            <Save size={16} />
            <span>{busy ? 'Saving…' : 'Save Preferences'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
