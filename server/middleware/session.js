import { randomBytes } from 'node:crypto';
import session from 'express-session';
import { ObjectId } from 'mongodb';
import { publicUser, users } from '../database/users.js';

export const sessionCookieName = 'miestorenginiai.sid';
export const sessionCookieOptions = { path: '/', httpOnly: true, sameSite: 'lax' };

export const sessionMiddleware = session({
  name: sessionCookieName,
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { ...sessionCookieOptions, secure: 'auto', maxAge: 8 * 60 * 60 * 1000 }
});

export async function getSessionUser(req) {
  const userId = req.session?.userId;
  const user = userId
    ? await users.findOne(
      { _id: ObjectId.createFromHexString(userId), isBlocked: false },
      { projection: { name: 1, email: 1, role: 1 } }
    )
    : null;

  return user ? publicUser(user) : null;
}

export async function requireUser(req, res, next) {
  const user = await getSessionUser(req);

  if (!user) {
    return res.status(401).json({ error: 'Prisijunkite, kad galėtumėte tęsti.' });
  }

  req.user = user;
  next();
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Šis veiksmas prieinamas tik administratoriui.' });
  }

  next();
}
