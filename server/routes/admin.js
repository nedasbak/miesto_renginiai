import { Router, json } from 'express';
import { ObjectId } from 'mongodb';
import { activeEventFilter, eventDetails, events } from '../database/events.js';
import { requireAdmin, requireUser } from '../middleware/session.js';

const adminRouter = Router();

adminRouter.use(requireUser, requireAdmin, (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  next();
});

function moderationDetails(event) {
  return { ...eventDetails(event), userId: event.userId.toHexString() };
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

export default adminRouter;
