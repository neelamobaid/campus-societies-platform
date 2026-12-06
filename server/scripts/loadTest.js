// Load test: 200 students try to take 50 seats at the same moment.
// Needs the server running. Creates temporary data and removes it afterwards.
if (process.platform === 'win32') {
  require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
}

require('dotenv').config();
const fs = require('node:fs');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Society = require('../models/Society');
const Event = require('../models/Event');
const Registration = require('../models/Registration');

const BASE_URL = process.env.LOAD_TEST_URL || 'http://localhost:5000';
const SEATS = 50;
const PEOPLE = 200;
const TEST_EMAIL = /^loadtest\d+@example\.com$/;

async function cleanUp(eventId) {
  if (eventId) {
    await Registration.deleteMany({ event: eventId });
    await Event.deleteOne({ _id: eventId });
  }
  await User.deleteMany({ email: TEST_EMAIL });
}

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  await cleanUp(null); // remove leftovers from an earlier run

  const society = await Society.findOne();
  if (!society) throw new Error('Create a society first');

  const event = await Event.create({
    society: society._id,
    title: 'LOAD TEST EVENT',
    description: 'Temporary event created by the load test.',
    startsAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    venue: 'Test Hall',
    seatLimit: SEATS,
    registrationDeadline: new Date(Date.now() + 6 * 24 * 3600 * 1000),
  });

  try {
    const users = await User.insertMany(
      Array.from({ length: PEOPLE }, (_, i) => ({
        name: `Load Test ${i + 1}`,
        email: `loadtest${i + 1}@example.com`,
        passwordHash: 'not-a-real-hash', // these users never log in
      }))
    );
    const tokens = users.map((u) => jwt.sign({ userId: u._id }, process.env.JWT_SECRET, { expiresIn: '10m' }));

    console.log(`Sending ${PEOPLE} registrations at once for ${SEATS} seats...`);
    const startedAt = Date.now();

        const results = await Promise.all(
      tokens.map((token) =>
        fetch(`${BASE_URL}/api/registrations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ eventId: String(event._id) }),
        })
          .then(async (response) => {
            const body = await response.json().catch(() => ({}));
            return { code: response.status, status: body.status };
          })
          .catch(() => ({ code: 'network error' }))
      )
    );

    const seconds = ((Date.now() - startedAt) / 1000).toFixed(2);
    const confirmed = results.filter((r) => r.code === 201 && r.status === 'confirmed').length;
    const waitlisted = results.filter((r) => r.code === 201 && r.status === 'waitlisted').length;
    const other = PEOPLE - confirmed - waitlisted;

    // Check the database itself, not just what the server replied
    const finalEvent = await Event.findById(event._id);
    const confirmedRecords = await Registration.countDocuments({ event: event._id, status: 'confirmed' });
    const waitlistedRecords = await Registration.countDocuments({ event: event._id, status: 'waitlisted' });

    const passed =
      confirmed === SEATS &&
      finalEvent.confirmedCount === SEATS &&
      confirmedRecords === SEATS &&
      waitlistedRecords === PEOPLE - SEATS &&
      other === 0;

    const report = [
      `Load test, ${new Date().toISOString()}`,
      `  Students: ${PEOPLE}, seats: ${SEATS}, time: ${seconds}s`,
      `  Got a confirmed seat: ${confirmed}`,
      `  Put on the waitlist: ${waitlisted}`,
      `  Other results: ${other}`,
      `  Seat counter in database: ${finalEvent.confirmedCount}`,
      `  Confirmed records: ${confirmedRecords}, waitlisted records: ${waitlistedRecords}`,
      `  RESULT: ${passed ? 'PASS, never oversold' : 'FAIL'}`,
      '',
    ].join('\n');

    console.log(report);
    fs.appendFileSync('load-test-results.txt', report + '\n');
  } finally {
    await cleanUp(event._id);
    await mongoose.disconnect();
  }
}

run().catch((error) => {
  console.error('Load test failed:', error.message);
  process.exit(1);
});