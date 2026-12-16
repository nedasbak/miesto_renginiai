const nonEmptyString = { bsonType: 'string', minLength: 1 };
const reference = { bsonType: 'objectId' };
export const categoryNameCollation = { locale: 'lt', strength: 2 };

const schemas = {
  users: {
    bsonType: 'object',
    required: ['name', 'email', 'passwordHash', 'role', 'isBlocked'],
    properties: {
      name: nonEmptyString,
      email: nonEmptyString,
      passwordHash: nonEmptyString,
      role: { enum: ['user', 'admin'] },
      isBlocked: { bsonType: 'bool' }
    }
  },
  categories: {
    bsonType: 'object',
    required: ['name'],
    properties: { name: nonEmptyString }
  },
  events: {
    bsonType: 'object',
    required: ['userId', 'categoryId', 'title', 'startsAt', 'location', 'imagePath', 'status'],
    properties: {
      userId: reference,
      categoryId: reference,
      title: nonEmptyString,
      startsAt: { bsonType: 'date' },
      location: nonEmptyString,
      imagePath: nonEmptyString,
      status: { enum: ['pending', 'approved', 'blocked'] }
    }
  },
  ratings: {
    bsonType: 'object',
    required: ['eventId', 'createdAt'],
    properties: {
      eventId: reference,
      createdAt: { bsonType: 'date' }
    }
  }
};

export async function initializeCollections(db) {
  for (const [name, schema] of Object.entries(schemas)) {
    await db.createCollection(name, { validator: { $jsonSchema: schema } });
  }

  await db.collection('users').createIndex({ email: 1 }, { unique: true });
  await db.collection('categories').createIndex(
    { name: 1 },
    { unique: true, collation: categoryNameCollation }
  );
  await db.collection('events').createIndexes([
    { key: { status: 1, startsAt: 1 } },
    { key: { categoryId: 1, startsAt: 1 } },
    { key: { userId: 1 } }
  ]);
  await db.collection('ratings').createIndex({ eventId: 1 });
}
