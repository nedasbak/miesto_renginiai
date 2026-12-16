import express from 'express';
import { connectDatabase } from './database/db.js';
import { sessionMiddleware } from './middleware/session.js';
import authRouter from './routes/auth.js';
import categoriesRouter from './routes/categories.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', sessionMiddleware);
app.use('/api/auth', express.json({ limit: '16kb' }), authRouter);
app.use('/api/categories', categoriesRouter);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  if (error.status === 413) {
    return res.status(413).json({ error: 'Užklausos duomenys per dideli.' });
  }

  if (error.status === 400 || error.status === 415) {
    return res.status(error.status).json({ error: 'Netinkamas užklausos formatas.' });
  }

  console.error(error);
  res.status(500).json({ error: 'Įvyko serverio klaida.' });
});

await connectDatabase();

const server = app.listen(port, () => {
  console.log(`Serveris veikia adresu http://localhost:${server.address().port}`);
});
