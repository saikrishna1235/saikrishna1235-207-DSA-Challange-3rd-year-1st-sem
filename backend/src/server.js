import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import problems from './routes/problems.js';
import dashboard from './routes/dashboard.js';
import leaderboard from './routes/leaderboard.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '250kb' }));
app.use(cookieParser());

const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  })
);

app.use('/api/auth', rateLimit({ windowMs: 900000, max: 100 }), auth);
app.use('/api/problems', problems);
app.use('/api/dashboard', dashboard);
app.use('/api/leaderboard', leaderboard);
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'DSA Curriculum API is running'
  });
});

const port = process.env.PORT || 10000;
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => app.listen(port, () => console.log('API listening on ' + port)))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
