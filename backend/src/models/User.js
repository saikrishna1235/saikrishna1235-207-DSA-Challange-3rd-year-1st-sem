import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    email: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      required: true
    },
    passwordHash: { type: String, required: true },
    role: { type: String, default: 'user' },
    displayName: { type: String, trim: true, default: '' },
    avatarColor: { type: String, default: '#6366f1' },
    bio: { type: String, maxlength: 240, default: '' },
    dailyGoal: { type: Number, min: 1, max: 15, default: 2 },
    streakFreezes: { type: Number, min: 0, max: 10, default: 2 },
    freezeDates: { type: [String], default: [] },
    showOnLeaderboard: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model('User', schema);
