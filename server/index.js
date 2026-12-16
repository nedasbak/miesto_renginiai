import express from 'express';
import { connectDatabase } from './database/db.js';

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

await connectDatabase();

const server = app.listen(port, () => {
  console.log(`Serveris veikia adresu http://localhost:${server.address().port}`);
});
