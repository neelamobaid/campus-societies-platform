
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
const SEATS = 10;
const PEOPLE = 30;
const TEST_EMAIL = /^loadtest\d+@example\.com$/;

async function cleanUp(eventId) {
  if (eventId) {
    await Registration.deleteMany({ event: eventId });
    await Event.deleteOne({ _id: eventId });
  }
  await User.deleteMany({ email: TEST_EMAIL });
}

async function post(path, token, body) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body || {}),
  });
  return { code: response.status, body: await response.json().catch(() => ({})) };
}

const range = (from, to) => Array.from({ length: to - from }, (_, i) => from + i);
const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i]);

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  await cleanUp(null);

  const society = await Society.findOne();
  if (!society) throw new Error('Create a society first');

  const event = await Event.create({
    society: society._id,
    title: 'PROMOTION TEST EVENT',
    description: 'Temporary event created by the promotion test.',
    startsAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    venue: 'Test Hall',
    seatLimit: SEATS,
    registrationDeadline: new Date(Date.now() + 6 * 24 * 3600 * 1000),
  });

  try {
    const users = await User.insertMany(
      range(0, PEOPLE).map((i) => ({
        name: `Promotion Test ${i + 1}`,
        email: `loadtest${i + 1}@example.com`,
        passwordHash: 'not-a-real-hash', // these users never log in
      }))
    );
    const tokens = users.map((u) => jwt.sign({ userId: u._id }, process.env.JWT_SECRET, { expiresIn: '10m' }));

    // One by one, so the queue order is known
    console.log(`Registering ${PEOPLE} people one by one for ${SEATS} seats...`);
    const registrationIds = [];
    for (let i = 0; i < PEOPLE; i++) {
      const { body } = await post('/api/registrations', tokens[i], { eventId: String(event._id) });
      registrationIds.push(body._id);
    }

    // The 10 seat holders cancel at the same moment
    console.log(`Cancelling ${SEATS} confirmed seats at once...`);
    const cancels = await Promise.all(
      range(0, SEATS).map((i) => post(`/api/registrations/${registrationIds[i]}/cancel`, tokens[i]))
    );
    const cancelledOk = cancels.filter((r) => r.code === 200).length;

    // Check the database itself
    const personNumber = new Map(users.map((u, i) => [String(u._id), i]));
    const records = await Registration.find({ event: event._id });
    const people = (status) =>
      records
        .filter((r) => r.status === status)
        .map((r) => personNumber.get(String(r.user)))
        .sort((a, b) => a - b);

    const confirmed = people('confirmed');
    const waitlisted = people('waitlisted');
    const cancelled = people('cancelled');
    const finalEvent = await Event.findById(event._id);

    const passed =
      cancelledOk === SEATS &&
      finalEvent.confirmedCount === SEATS &&
      same(confirmed, range(SEATS, 2 * SEATS)) &&
      same(waitlisted, range(2 * SEATS, PEOPLE)) &&
      same(cancelled, range(0, SEATS));

    const list = (indices) => indices.map((i) => i + 1).join(', ');
    const report = [
      `Promotion test, ${new Date().toISOString()}`,
      `  People: ${PEOPLE}, seats: ${SEATS}, cancellations at once: ${cancelledOk} of ${SEATS}`,
      `  Confirmed afterwards (person numbers): ${list(confirmed)}`,
      `  Still waiting: ${list(waitlisted)}`,
      `  Cancelled: ${list(cancelled)}`,
      `  Seat counter in database: ${finalEvent.confirmedCount} (seats: ${SEATS})`,
      `  RESULT: ${passed ? 'PASS, first ten in line promoted in order, nobody twice' : 'FAIL'}`,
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
  console.error('Promotion test failed:', error.message);
  process.exit(1);
});