import { Router, json } from 'express';
import { MongoServerError } from 'mongodb';
import db from '../database/db.js';
import { categoryNameCollation } from '../database/schema.js';
import { requireAdmin, requireUser } from '../middleware/session.js';

const categoriesRouter = Router();
const categories = db.collection('categories');

categoriesRouter.get('/', async (req, res) => {
  const documents = await categories.find({}, {
    sort: { name: 1 },
    collation: categoryNameCollation
  }).toArray();

  res.json({ categories: documents.map(({ _id, name }) => ({ id: _id.toHexString(), name })) });
});

categoriesRouter.post('/', requireUser, requireAdmin, json({ limit: '16kb' }), async (req, res) => {
  const { name } = req.body ?? {};
  const categoryName = typeof name === 'string' ? name.trim().normalize('NFC') : '';

  if (!categoryName || categoryName.length > 80) {
    return res.status(400).json({ error: 'Įveskite kategorijos pavadinimą iki 80 simbolių.' });
  }

  try {
    const { insertedId } = await categories.insertOne({ name: categoryName });
    res.status(201).json({ category: { id: insertedId.toHexString(), name: categoryName } });
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return res.status(409).json({ error: 'Kategorija tokiu pavadinimu jau yra.' });
    }

    throw error;
  }
});

export default categoriesRouter;
