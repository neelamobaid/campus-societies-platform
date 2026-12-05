const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Event = require('../models/Event');
const Society = require('../models/Society');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const eventSchema = z
  .object({
    societyId: z.string().refine((id) => mongoose.isValidObjectId(id), 'Invalid society'),
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(10).max(2000),
    startsAt: z.coerce.date(),
    venue: z.string().trim().min(2).max(120),
    seatLimit: z.number().int().min(1).max(5000),
    registrationDeadline: z.coerce.date(),
  })
  .refine((data) => data.startsAt > new Date(), {
    message: 'The event must be in the future',
    path: ['startsAt'],
  })
  .refine((data) => data.registrationDeadline <= data.startsAt, {
    message: 'Registration must close before the event starts',
    path: ['registrationDeadline'],
  });

router.post('/', requireAuth, async (req, res) => {
  const result = eventSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: result.error.issues[0].message });
  }

  const { societyId, ...fields } = result.data;

  const society = await Society.findById(societyId);
  if (!society) {
    return res.status(404).json({ message: 'Society not found' });
  }

  const isSuperAdmin = req.user.role === 'superAdmin';
  const isAdminOfThisSociety = society.admins.some((adminId) => adminId.equals(req.user._id));
  if (!isSuperAdmin && !isAdminOfThisSociety) {
    return res.status(403).json({ message: 'You can only create events for your own society' });
  }

  const event = await Event.create({ ...fields, society: society._id });
  res.status(201).json(event);
});

function canManage(user, society) {
  if (user.role === 'superAdmin') return true;
  return Boolean(society) && society.admins.some((adminId) => adminId.equals(user._id));
}

async function findEventForManager(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: 'Event not found' });
    return null;
  }
  const event = await Event.findById(req.params.id);
  if (!event) {
    res.status(404).json({ message: 'Event not found' });
    return null;
  }
  const society = await Society.findById(event.society);
  if (!canManage(req.user, society)) {
    res.status(403).json({ message: 'You can only manage events of your own society' });
    return null;
  }
  return event;
}

const updateSchema = z.strictObject({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
  startsAt: z.coerce.date(),
  venue: z.string().trim().min(2).max(120),
  seatLimit: z.number().int().min(1).max(5000),
  registrationDeadline: z.coerce.date(),
}).partial();

router.get('/', async (req, res) => {
  const filter = { status: 'active', startsAt: { $gte: new Date() } };

  if (req.query.society !== undefined) {
    if (typeof req.query.society !== 'string' || !mongoose.isValidObjectId(req.query.society)) {
      return res.json([]);
    }
    filter.society = req.query.society;
  }

  const events = await Event.find(filter).sort('startsAt').populate('society', 'name');
  res.json(events);
});

router.get('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Event not found' });
  }
  const event = await Event.findById(req.params.id).populate('society', 'name');
  if (!event) {
    return res.status(404).json({ message: 'Event not found' });
  }
  res.json(event);
});

router.patch('/:id', requireAuth, async (req, res) => {
  const event = await findEventForManager(req, res);
  if (!event) return;

  const result = updateSchema.safeParse(req.body);
  if (!result.success || Object.keys(result.data).length === 0) {
    return res.status(400).json({ message: 'Send at least one valid field to change' });
  }
  if (event.status === 'cancelled') {
    return res.status(409).json({ message: 'A cancelled event cannot be edited' });
  }
  if (result.data.startsAt && result.data.startsAt <= new Date()) {
    return res.status(400).json({ message: 'The event must be in the future' });
  }

  Object.assign(event, result.data);
  if (event.registrationDeadline > event.startsAt) {
    return res.status(400).json({ message: 'Registration must close before the event starts' });
  }

  await event.save();
  res.json(event);
});

router.post('/:id/cancel', requireAuth, async (req, res) => {
  const event = await findEventForManager(req, res);
  if (!event) return;

  event.status = 'cancelled';
  await event.save();
  res.json(event);
});

module.exports = router;