import { Router } from 'express';
import { ObjectId } from 'mongodb';
import db from '../database/db.js';
import { requireUser } from '../middleware/session.js';
import { deleteEventImage, eventImageDirectory, readEventForm, saveEventImage } from '../services/eventImages.js';

const eventsRouter = Router();
const events = db.collection('events');
const categories = db.collection('categories');

function eventDetails(event) {
  const id = event._id.toHexString();

  return {
    id,
    title: event.title,
    categoryId: event.categoryId.toHexString(),
    startsAt: event.startsAt,
    location: event.location,
    status: event.status,
    imageUrl: '/api/events/' + id + '/image'
  };
}

function parseStartTime(value) {
  if (typeof value !== 'string') return null;

  const iso = value.trim().replace(/(\d{2}:\d{2}:\d{2})Z$/, '$1.000Z');
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) || date.toISOString() !== iso ? null : date;
}

eventsRouter.get('/mine', requireUser, async (req, res) => {
  const userId = ObjectId.createFromHexString(req.user.id);
  const documents = await events.find({ userId }).sort({ startsAt: 1, _id: 1 }).toArray();

  res.set('Cache-Control', 'private, no-store');
  res.json({ events: documents.map(eventDetails) });
});

eventsRouter.get('/:eventId/image', requireUser, async (req, res, next) => {
  const { eventId } = req.params;
  if (!ObjectId.isValid(eventId)) {
    return res.status(404).json({ error: 'Renginio nuotrauka nerasta.' });
  }

  const event = await events.findOne(
    { _id: ObjectId.createFromHexString(eventId), userId: ObjectId.createFromHexString(req.user.id) },
    { projection: { imagePath: 1 } }
  );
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

eventsRouter.post('/', requireUser, readEventForm, async (req, res) => {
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

  const category = await categories.findOne({ _id: ObjectId.createFromHexString(categoryId) });
  if (!category) {
    return res.status(400).json({ error: 'Pasirinkta kategorija neegzistuoja.' });
  }

  const imagePath = await saveEventImage(req.file);
  if (!imagePath) {
    return res.status(400).json({ error: 'Įkelkite JPEG, PNG arba WebP nuotrauką.' });
  }

  const event = {
    userId: ObjectId.createFromHexString(req.user.id),
    categoryId: category._id,
    title: titleText,
    startsAt: date,
    location: locationText,
    imagePath,
    status: 'pending'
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

export default eventsRouter;
