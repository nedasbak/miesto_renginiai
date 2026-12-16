import { MongoClient } from 'mongodb';
import { initializeCollections } from './schema.js';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
const db = client.db(process.env.MONGODB_DB || 'miesto_renginiai');

export async function connectDatabase() {
  try {
    await client.connect();
    await db.command({ ping: 1 });
    await initializeCollections(db);
  } catch (error) {
    await client.close();
    throw error;
  }
}

export function closeDatabase() {
  return client.close();
}

export default db;
