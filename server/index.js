import express from 'express';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { connectDatabase } from './database/db.js';
import { sessionMiddleware } from './middleware/session.js';
import adminRouter from './routes/admin.js';
import authRouter from './routes/auth.js';
import categoriesRouter from './routes/categories.js';
import eventsRouter from './routes/events.js';

const app = express();
const server = createServer(app);
const port = Number(process.env.PORT ?? 3000);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', sessionMiddleware);
app.use('/api/admin', adminRouter);
app.use('/api/auth', express.json({ limit: '16kb' }), authRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/events', eventsRouter);
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'API adresas nerastas.' });
});

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => {
  res.status(204).end();
});

if (process.argv.includes('--dev')) {
  const { createServer: createViteServer } = await import('vite');
  const vite = await createViteServer({ server: { middlewareMode: true, ws: { server } } });
  app.use(vite.middlewares);
} else {
  const clientDirectory = resolve(import.meta.dirname, '../dist');
  app.use(express.static(clientDirectory));
  app.get(['/renginiai', '/registracija'], (req, res) => {
    res.sendFile('index.html', { root: clientDirectory });
  });
}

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

server.listen(port, () => {
  console.log(`Serveris veikia adresu http://localhost:${server.address().port}`);
});
