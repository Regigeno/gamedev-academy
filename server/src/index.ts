import express from 'express';
import cors from 'cors';
import { authRouter } from './routes/auth.js';
import { progressRouter } from './routes/progress.js';
import { questsRouter } from './routes/quests.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { projectsRouter } from './routes/projects.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gamedev-academy-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRouter);
app.use('/api/progress', progressRouter);
app.use('/api/quests', questsRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/projects', projectsRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`GameDev Academy API running on http://localhost:${PORT}`);
});
