// One-off fix: give events created before this field existed a count of 0.
// Safe to run more than once.
if (process.platform === 'win32') {
  require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
}

require('dotenv').config();
const mongoose = require('mongoose');
const Event = require('../models/Event');

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);

  const result = await Event.updateMany(
    { confirmedCount: { $exists: false } },
    { $set: { confirmedCount: 0 } }
  );
  console.log('Events updated:', result.modifiedCount);

  await mongoose.disconnect();
}

run().catch((error) => {
  console.error('Failed:', error.message);
  process.exit(1);
});