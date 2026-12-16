import { Router } from 'express';
import bcrypt from 'bcrypt';
import { MongoServerError } from 'mongodb';
import db from '../database/db.js';

const authRouter = Router();
const users = db.collection('users');
const emailPattern = /^[^\s@\u0000-\u001f\u007f]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

authRouter.post('/register', async (req, res) => {
  const { name, email, password } = req.body ?? {};
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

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
    res.status(201).json({
      user: { id: insertedId.toHexString(), name: account.name, email: account.email, role: account.role }
    });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return res.status(409).json({ error: 'Šis el. paštas jau užregistruotas.' });
    }

    throw error;
  }
});

export default authRouter;
