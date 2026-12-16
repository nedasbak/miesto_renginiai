import { Router, json } from 'express';
import { ObjectId } from 'mongodb';
import { activeEventFilter, eventDetails, events } from '../database/events.js';
import { publicUser, users } from '../database/users.js';
import { requireAdmin, requireUser } from '../middleware/session.js';

const adminRouter = Router();
const userProjection = { name: 1, email: 1, role: 1, isBlocked: 1 };

adminRouter.use(requireUser, requireAdmin, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

function moderationDetails(event) {
  return { ...eventDetails(event), userId: event.userId.toHexString() };
}

function userDetails(user) {
  return { ...publicUser(user), isBlocked: user.isBlocked };
}

adminRouter.get('/events', async (req, res) => {
  const documents = await events.find(activeEventFilter).sort({ startsAt: 1, _id: 1 }).toArray();
  res.json({ events: documents.map(moderationDetails) });
});

adminRouter.patch('/events/:eventId/status', json({ limit: '16kb' }), async (req, res) => {
  const { eventId } = req.params;
  const { status } = req.body ?? {};

  if (!ObjectId.isValid(eventId)) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  if (status !== 'approved' && status !== 'blocked') {
    return res.status(400).json({ error: 'Renginį galima patvirtinti arba blokuoti.' });
  }

  const event = await events.findOneAndUpdate(
    { _id: ObjectId.createFromHexString(eventId), ...activeEventFilter },
    { $set: { status } },
    { returnDocument: 'after' }
  );

  if (!event) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  res.json({ event: moderationDetails(event) });
});

adminRouter.get('/users', async (req, res) => {
  const documents = await users.find(
    { role: 'user' },
    { projection: userProjection, sort: { email: 1 } }
  ).toArray();

  res.json({ users: documents.map(userDetails) });
});

adminRouter.patch('/users/:userId', json({ limit: '16kb' }), async (req, res) => {
  const { userId } = req.params;
  const { isBlocked } = req.body ?? {};

  if (!ObjectId.isValid(userId)) {
    return res.status(404).json({ error: 'Vartotojas nerastas.' });
  }

  if (isBlocked !== true) {
    return res.status(400).json({ error: 'Nurodykite, kad vartotojas turi būti užblokuotas.' });
  }

  const user = await users.findOneAndUpdate(
    { _id: ObjectId.createFromHexString(userId), role: 'user' },
    { $set: { isBlocked: true } },
    { projection: userProjection, returnDocument: 'after' }
  );

  if (!user) {
    return res.status(404).json({ error: 'Vartotojas nerastas.' });
  }

  res.json({ user: userDetails(user) });
});

export default adminRouter;
