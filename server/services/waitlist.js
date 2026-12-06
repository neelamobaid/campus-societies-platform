const Event = require('../models/Event');
const Registration = require('../models/Registration');

// Fill free seats from the waitlist, first in line first.
async function promoteFromWaitlist(eventId) {
  const promoted = [];

  while (true) {
    // 1. Claim a free seat (one indivisible step, same idea as registering)
    const event = await Event.findOneAndUpdate(
      { _id: eventId, status: 'active', $expr: { $lt: ['$confirmedCount', '$seatLimit'] } },
      { $inc: { confirmedCount: 1 } },
      { returnDocument: 'after' }
    );
    if (!event) break; // no free seat, or the event was cancelled

    // 2. Take the first person in line (also one indivisible step)
    const next = await Registration.findOneAndUpdate(
      { event: eventId, status: 'waitlisted' },
      { $set: { status: 'confirmed' } },
      { sort: { queuedAt: 1, _id: 1 }, returnDocument: 'after' }
    );

    if (!next) {
      // Nobody is waiting, so give the seat back
      await Event.updateOne({ _id: eventId }, { $inc: { confirmedCount: -1 } });
      break;
    }
    promoted.push(next);
  }

  return promoted;
}

module.exports = { promoteFromWaitlist };