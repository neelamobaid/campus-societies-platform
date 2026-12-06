const express = require('express');
const mongoose = require('mongoose');
const { z } = require('zod');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const { requireAuth } = require('../middleware/auth');
const { promoteFromWaitlist } = require('../services/waitlist');
const { actionLimiter } = require('../middleware/rateLimits');

const router = express.Router();

const registerSchema = z.object({
  eventId: z.string().refine((id) => mongoose.isValidObjectId(id), 'Invalid event'),
});

// Place in the queue: 1 = first in line
async function waitlistPosition(registration) {
  const eventId = registration.event._id || registration.event;
  return Registration.countDocuments({
    event: eventId,
    status: 'waitlisted',
    $or: [
      { queuedAt: { $lt: registration.queuedAt } },
      { queuedAt: registration.queuedAt, _id: { $lte: registration._id } },
    ],
  });
}

// Someone who cancelled earlier may register again: remove the old cancelled record first
async function clearCancelled(userId, eventId) {
  await Registration.deleteOne({ user: userId, event: eventId, status: 'cancelled' });
}

// Register for an event (confirmed if a seat is free, otherwise waitlisted)
router.post('/', requireAuth, actionLimiter, async (req, res) => {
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
      await clearCancelled(req.user._id, existing._id);
      const registration = await Registration.create({
        user: req.user._id,
        event: existing._id,
        status: 'waitlisted',
      });

      // A seat may have been freed a moment ago, so let the queue move if it can
      await promoteFromWaitlist(existing._id);
      const current = await Registration.findById(registration._id);
      const position = current.status === 'waitlisted' ? await waitlistPosition(current) : null;
      return res.status(201).json({ ...current.toObject(), position });
    } catch (error) {
      if (error.code === 11000) {
        return res.status(409).json({ message: 'You are already registered for this event' });
      }
      throw error;
    }
  }

  // Step 2: record who holds the seat
  try {
    await clearCancelled(req.user._id, event._id);
    const registration = await Registration.create({
      user: req.user._id,
      event: event._id,
      status: 'confirmed',
    });
    return res.status(201).json(registration);
  } catch (error) {
    // The seat could not be recorded, so give it back and let the queue use it
    await Event.updateOne({ _id: event._id }, { $inc: { confirmedCount: -1 } });
    await promoteFromWaitlist(event._id);

    if (error.code === 11000) {
      return res.status(409).json({ message: 'You are already registered for this event' });
    }
    throw error;
  }
});

// My registrations (confirmed, waitlisted and cancelled)
router.get('/mine', requireAuth, async (req, res) => {
  const registrations = await Registration.find({ user: req.user._id })
    .populate('event', 'title startsAt venue status')
    .sort('-createdAt');

  const result = await Promise.all(
    registrations.map(async (registration) => ({
      ...registration.toObject(),
      position: registration.status === 'waitlisted' ? await waitlistPosition(registration) : null,
    }))
  );
  res.json(result);
});

// Cancel my registration. If it held a seat, the first person in line gets it.
router.post('/:id/cancel', requireAuth, actionLimiter, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: 'Registration not found' });
  }

  // Only one cancel request can flip the status, so a double tap cannot free two seats
  const before = await Registration.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: { $in: ['confirmed', 'waitlisted'] } },
    { $set: { status: 'cancelled' } },
    { returnDocument: 'before' }
  );

  if (!before) {
    const exists = await Registration.exists({ _id: req.params.id, user: req.user._id });
    if (!exists) {
      return res.status(404).json({ message: 'Registration not found' });
    }
    return res.status(409).json({ message: 'This registration is already cancelled' });
  }

  if (before.status === 'confirmed') {
    await Event.updateOne({ _id: before.event }, { $inc: { confirmedCount: -1 } });
    await promoteFromWaitlist(before.event);
  }

  res.json({ ...before.toObject(), status: 'cancelled' });
});

module.exports = router;