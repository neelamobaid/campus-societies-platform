const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const registerSchema = z.object({
  eventId: z.string().refine((id) => mongoose.isValidObjectId(id), 'Invalid event'),
});

// Place in the queue: 1 = first in line
async function waitlistPosition(registration) {
  return Registration.countDocuments({
    event: registration.event,
    status: 'waitlisted',
    $or: [
      { queuedAt: { $lt: registration.queuedAt } },
      { queuedAt: registration.queuedAt, _id: { $lte: registration._id } },
    ],
  });
}

router.post('/', requireAuth, async (req, res) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    return res.status(400).json({ message: 'Send a valid eventId' });
  }
  const { eventId } = result.data;

  // Step 1: check for a free seat AND take it, as one indivisible database operation
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      status: 'active',
      registrationDeadline: { $gt: new Date() },
      $expr: { $lt: ['$confirmedCount', '$seatLimit'] },
    },
    { $inc: { confirmedCount: 1 } },
    { returnDocument: 'after' }
  );

  if (!event) {
    // No seat was taken. Work out why, so the message is helpful.
    const existing = await Event.findById(eventId);
    if (!existing) {
      return res.status(404).json({ message: 'Event not found' });
    }
    if (existing.status === 'cancelled') {
      return res.status(409).json({ message: 'This event was cancelled' });
    }
    if (existing.registrationDeadline <= new Date()) {
      return res.status(409).json({ message: 'Registration for this event has closed' });
    }
        // The event is active and open, so it must be full: join the waitlist
    try {
      const registration = await Registration.create({
        user: req.user._id,
        event: existing._id,
        status: 'waitlisted',
      });
      const position = await waitlistPosition(registration);
      return res.status(201).json({ ...registration.toObject(), position });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: 'You are already registered for this event' });
      }
      throw error;
    }
  }

  // Step 2: record who holds the seat
  try {
    const registration = await Registration.create({
      user: req.user._id,
      event: event._id,
      status: 'confirmed',
    });
    return res.status(201).json(registration);
  } catch (error) {
    // The seat was taken but could not be recorded, so give it back
    await Event.updateOne({ _id: event._id }, { $inc: { confirmedCount: -1 } });

    if (error.code === 11000) {
      return res.status(409).json({ message: 'You are already registered for this event' });
    }
    throw error;
  }
});

module.exports = router;