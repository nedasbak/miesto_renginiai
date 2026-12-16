import { Router } from 'express';
import bcrypt from 'bcrypt';
import { MongoServerError } from 'mongodb';
import { publicUser, users } from '../database/users.js';
import { getSessionUser, requireUser, sessionCookieName, sessionCookieOptions } from '../middleware/session.js';

const authRouter = Router();
const emailPattern = /^[^\s@\u0000-\u001f\u007f]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

authRouter.use((req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = req.body ?? {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedName || normalizedName.length > 100) {
    return res.status(400).json({ error: 'Įveskite vardą iki 100 simbolių.' });
  }

  if (normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
    return res.status(400).json({ error: 'Įveskite galiojantį el. pašto adresą.' });
  }

  if (typeof password !== 'string' || !password.trim() || Array.from(password).length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Slaptažodis turi būti bent 8 simbolių ir ne ilgesnis kaip 72 baitai.' });
  }

  const account = {
    name: normalizedName,
    email: normalizedEmail,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'user',
    isBlocked: false
  };

  try {
    const { insertedId } = await users.insertOne(account);
    res.status(201).json({ user: publicUser({ ...account, _id: insertedId }) });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return res.status(409).json({ error: 'Šis el. paštas jau užregistruotas.' });
    }

    throw error;
  }
});

authRouter.post('/login', async (req, res, next) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Įveskite el. paštą ir galiojantį slaptažodį.' });
  }

  const account = await users.findOne({ email: normalizedEmail });

  if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
    return res.status(401).json({ error: 'Neteisingas el. paštas arba slaptažodis.' });
  }

  if (account.isBlocked) {
    return res.status(403).json({ error: 'Jūsų paskyra užblokuota.' });
  }

  const user = publicUser(account);
  req.session.regenerate(error => {
    if (error) return next(error);

    req.session.userId = user.id;
    req.session.save(saveError => {
      if (saveError) return next(saveError);

      res.json({ user });
    });
  });
});

authRouter.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user });
});

authRouter.get('/session', async (req, res) => {
  res.json({ user: await getSessionUser(req) });
});

authRouter.post('/logout', (req, res, next) => {
  req.session.destroy(error => {
    if (error) return next(error);

    res.clearCookie(sessionCookieName, { ...sessionCookieOptions, secure: req.secure });
    res.status(204).end();
  });
});

export default authRouter;
