import db from './db.js';

export const users = db.collection('users');

export function publicUser({ _id, name, email, role }) {
  return { id: _id.toHexString(), name, email, role };
}
