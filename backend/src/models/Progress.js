import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    problemNumber: { type: Number, required: true, index: true },
    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Done'],
      default: 'Not Started'
    },
    notes: { type: String, default: '' },
    approach: { type: String, default: '' },
    timeComplexity: { type: String, default: '' },
    spaceComplexity: { type: String, default: '' },
    codeSnippet: { type: String, default: '' },
    language: {
      type: String,
      enum: ['cpp', 'java', 'python', 'javascript'],
      default: 'cpp'
    },
    timeTaken: { type: String, default: '' },
    solveSeconds: { type: Number, min: 0, default: 0 },
    confidence: { type: Number, min: 1, max: 5, default: 3 },
    revisionNeeded: {
      type: String,
      enum: ['No', 'Needed', 'Done'],
      default: 'No'
    },
    solvedDate: { type: String, default: '' },
    completedAt: Date,
    nextReviewAt: Date
  },
  { timestamps: true }
);

schema.index({ userId: 1, problemNumber: 1 }, { unique: true });

export default mongoose.model('Progress', schema);
