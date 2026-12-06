const express = require('express');
const Event = require('../models/Event');
const Follow = require('../models/Follow');
const Registration = require('../models/Registration');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const [events, followedIds] = await Promise.all([
    Event.find({ status: 'active', startsAt: { $gte: new Date() } })
      .sort('startsAt')
      .populate('society', 'name'),
    Follow.distinct('society', { user: req.user._id }),
  ]);
  const followed = new Set(followedIds.map(String));

  // My own registration status for each of these events
  const mine = await Registration.find({
    user: req.user._id,
    event: { $in: events.map((event) => event._id) },
  }).select('event status');
  const myStatus = new Map(mine.map((r) => [String(r.event), r.status]));

  const items = events.map((event) => ({
    ...event.toObject(),
    seatsLeft: Math.max(event.seatLimit - event.confirmedCount, 0),
    fromFollowedSociety: followed.has(String(event.society?._id)),
    myRegistration: myStatus.get(String(event._id)) || null,
  }));

  res.json([
    ...items.filter((item) => item.fromFollowedSociety),
    ...items.filter((item) => !item.fromFollowedSociety),
  ]);
});

module.exports = router;