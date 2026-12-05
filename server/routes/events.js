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

// Create an event. Only an admin of THAT society (or the super admin) may do this.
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

module.exports = router;