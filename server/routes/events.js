import { Router } from 'express';
import { ObjectId } from 'mongodb';
import db from '../database/db.js';
import { activeEventFilter, eventDetails, events, publicEventFilter } from '../database/events.js';
import { getSessionUser, requireUser } from '../middleware/session.js';
import { deleteEventImage, eventImageDirectory, readEventForm, saveEventImage } from '../services/eventImages.js';

const eventsRouter = Router();
const categories = db.collection('categories');
const ratings = db.collection('ratings');

function parseStartTime(value) {
  if (typeof value !== 'string') return null;

  const iso = value.trim().replace(/(\d{2}:\d{2}:\d{2})Z$/, '$1.000Z');
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) || date.toISOString() !== iso ? null : date;
}

function ownedEventFilter(req) {
  const { eventId } = req.params;
  if (!ObjectId.isValid(eventId)) return null;

  return {
    _id: ObjectId.createFromHexString(eventId),
    userId: ObjectId.createFromHexString(req.user.id)
  };
}

eventsRouter.get('/', async (req, res) => {
  const { categoryId, from, to } = req.query;
  const filter = { ...publicEventFilter };

  if (categoryId !== undefined) {
    if (typeof categoryId !== 'string' || !ObjectId.isValid(categoryId)) {
      return res.status(400).json({ error: 'Pasirinkite galiojančią renginio kategoriją.' });
    }

    filter.categoryId = ObjectId.createFromHexString(categoryId);
  }

  const start = parseStartTime(from);
  const end = parseStartTime(to);

  if ((from !== undefined && !start) || (to !== undefined && !end)) {
    return res.status(400).json({ error: 'Nurodykite galiojančią filtro datą ir laiką.' });
  }

  if (start && end && start >= end) {
    return res.status(400).json({ error: 'Filtro pabaiga turi būti vėlesnė už pradžią.' });
  }

  if (start || end) {
    filter.startsAt = {};
    if (start) filter.startsAt.$gte = start;
    if (end) filter.startsAt.$lt = end;
  }

  const documents = await events.aggregate([
    { $match: filter },
    { $sort: { startsAt: 1, _id: 1 } },
    {
      $lookup: {
        from: ratings.collectionName,
        localField: '_id',
        foreignField: 'eventId',
        pipeline: [{ $count: 'total' }],
        as: 'ratingTotals'
      }
    }
  ]).toArray();

  res.json({
    events: documents.map(event => ({
      ...eventDetails(event),
      ratingCount: event.ratingTotals[0]?.total ?? 0
    }))
  });
});

eventsRouter.post('/:eventId/ratings', async (req, res) => {
  const { eventId } = req.params;
  if (!ObjectId.isValid(eventId)) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  const id = ObjectId.createFromHexString(eventId);
  const filter = { ...publicEventFilter, _id: id };
  const projection = { projection: { _id: 1 } };
  if (!await events.findOne(filter, projection)) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  const { insertedId } = await ratings.insertOne({ eventId: id, createdAt: new Date() });
  const ratingCount = await ratings.countDocuments({ eventId: id });

  if (!await events.findOne(filter, projection)) {
    await ratings.deleteOne({ _id: insertedId });
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  res.status(201).json({ ratingCount });
});

eventsRouter.get('/mine', requireUser, async (req, res) => {
  const userId = ObjectId.createFromHexString(req.user.id);
  const documents = await events.find({ userId, ...activeEventFilter }).sort({ startsAt: 1, _id: 1 }).toArray();

  res.set('Cache-Control', 'private, no-store');
  res.json({ events: documents.map(eventDetails) });
});

eventsRouter.get('/:eventId/image', async (req, res, next) => {
  const { eventId } = req.params;
  if (!ObjectId.isValid(eventId)) {
    return res.status(404).json({ error: 'Renginio nuotrauka nerasta.' });
  }

  const viewer = await getSessionUser(req);
  const filter = { _id: ObjectId.createFromHexString(eventId), ...activeEventFilter };
  if (viewer?.role !== 'admin') {
    filter.$or = [{ status: 'approved' }];
    if (viewer) filter.$or.push({ userId: ObjectId.createFromHexString(viewer.id) });
  }

  const event = await events.findOne(filter, { projection: { imagePath: 1 } });
  if (!event) {
    return res.status(404).json({ error: 'Renginio nuotrauka nerasta.' });
  }

  res.sendFile(event.imagePath, {
    root: eventImageDirectory,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' }
  }, error => {
    if (!error) return;

    if (error.status === 404 && !res.headersSent) {
      return res.status(404).json({ error: 'Renginio nuotrauka nerasta.' });
    }

    next(error);
  });
});

async function validateEventForm(req, res, next) {
  const { title, categoryId, startsAt, location } = req.body;
  const titleText = typeof title === 'string' ? title.trim() : '';
  const locationText = typeof location === 'string' ? location.trim() : '';
  const date = parseStartTime(startsAt);

  if (!titleText || titleText.length > 150) {
    return res.status(400).json({ error: 'Įveskite renginio pavadinimą iki 150 simbolių.' });
  }

  if (!locationText || locationText.length > 200) {
    return res.status(400).json({ error: 'Įveskite renginio vietą iki 200 simbolių.' });
  }

  if (!date) {
    return res.status(400).json({ error: 'Nurodykite galiojančią renginio datą ir laiką.' });
  }

  if (typeof categoryId !== 'string' || !ObjectId.isValid(categoryId)) {
    return res.status(400).json({ error: 'Pasirinkite renginio kategoriją.' });
  }

  const category = await categories.findOne(
    { _id: ObjectId.createFromHexString(categoryId) },
    { projection: { _id: 1 } }
  );
  if (!category) {
    return res.status(400).json({ error: 'Pasirinkta kategorija neegzistuoja.' });
  }

  req.eventFields = {
    categoryId: category._id,
    title: titleText,
    startsAt: date,
    location: locationText,
    status: 'pending'
  };
  next();
}

eventsRouter.post('/', requireUser, readEventForm, validateEventForm, async (req, res) => {
  const imagePath = await saveEventImage(req.file);
  if (!imagePath) {
    return res.status(400).json({ error: 'Įkelkite JPEG, PNG arba WebP nuotrauką.' });
  }

  const event = {
    ...req.eventFields,
    imagePath,
    userId: ObjectId.createFromHexString(req.user.id)
  };

  let insertedId;
  try {
    ({ insertedId } = await events.insertOne(event));
  } catch (error) {
    await deleteEventImage(imagePath).catch(console.error);
    throw error;
  }

  res.status(201).json({ event: eventDetails({ ...event, _id: insertedId }) });
});

async function requireEventOwner(req, res, next) {
  const ownership = ownedEventFilter(req);
  const filter = { ...ownership, ...activeEventFilter };
  if (!ownership || !await events.findOne(filter, { projection: { _id: 1 } })) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  req.eventFilter = filter;
  next();
}

eventsRouter.put('/:eventId', requireUser, requireEventOwner, readEventForm, validateEventForm, async (req, res) => {
  const changes = req.eventFields;
  if (req.file) {
    const imagePath = await saveEventImage(req.file);
    if (!imagePath) {
      return res.status(400).json({ error: 'Įkelkite JPEG, PNG arba WebP nuotrauką.' });
    }

    changes.imagePath = imagePath;
  }

  let previous;
  try {
    previous = await events.findOneAndUpdate(req.eventFilter, { $set: changes }, { returnDocument: 'before' });
  } catch (error) {
    if (changes.imagePath) await deleteEventImage(changes.imagePath).catch(console.error);
    throw error;
  }

  if (!previous) {
    if (changes.imagePath) await deleteEventImage(changes.imagePath).catch(console.error);
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  if (changes.imagePath) await deleteEventImage(previous.imagePath).catch(console.error);

  res.json({ event: eventDetails({ ...previous, ...changes }) });
});

eventsRouter.delete('/:eventId', requireUser, async (req, res) => {
  const filter = ownedEventFilter(req);
  const event = filter
    ? await events.findOneAndUpdate(
      filter,
      { $set: { isDeleting: true } },
      { projection: { imagePath: 1 } }
    )
    : null;

  if (!event) {
    return res.status(404).json({ error: 'Renginys nerastas.' });
  }

  await deleteEventImage(event.imagePath);
  await ratings.deleteMany({ eventId: event._id });
  await events.deleteOne({ ...filter, isDeleting: true });

  res.status(204).end();
});

export default eventsRouter;
