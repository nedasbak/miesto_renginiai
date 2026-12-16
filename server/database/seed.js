import bcrypt from 'bcrypt';
import { demoAccounts } from '../../shared/demoAccounts.js';
import db, { closeDatabase, connectDatabase } from './db.js';
import { categoryNameCollation } from './schema.js';
import { users } from './users.js';

const categoryNames = ['Muzika', 'Kultūra', 'Sportas', 'Edukacija', 'Šeimai', 'Bendruomenė'];

await connectDatabase();

try {
  const demoEmails = demoAccounts.map(account => account.email);
  const conflict = await users.findOne(
    { email: { $in: demoEmails }, isDemo: { $ne: true } },
    { projection: { email: 1 } }
  );
  if (conflict) throw new Error('Demonstracinės paskyros el. paštas jau užimtas: ' + conflict.email);

  for (const { password, ...account } of demoAccounts) {
    await users.updateOne(
      { email: account.email, isDemo: true },
      {
        $setOnInsert: {
          ...account,
          passwordHash: await bcrypt.hash(password, 12),
          isBlocked: false,
          isDemo: true
        }
      },
      { upsert: true }
    );
  }

  const categories = db.collection('categories');
  for (const name of categoryNames) {
    await categories.updateOne(
      { name },
      { $setOnInsert: { name } },
      { upsert: true, collation: categoryNameCollation }
    );
  }

  console.log('Demonstracinės paskyros ir pradinės kategorijos paruoštos.');
} finally {
  await closeDatabase();
}
