
if (process.platform === 'win32') {
  require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
}

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('../models/User');

async function seed() {
  const { SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD } = process.env;
  if (!SUPER_ADMIN_EMAIL || !SUPER_ADMIN_PASSWORD) {
    console.error('Set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD in .env first');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);

  const email = SUPER_ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    console.log('A user with that email already exists. Nothing changed.');
  } else {
    const passwordHash = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 12);
    await User.create({
      name: SUPER_ADMIN_NAME || 'Super Admin',
      email,
      passwordHash,
      role: 'superAdmin',
    });
    console.log('Super admin created.');
  }

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seeding failed:', error.message);
  process.exit(1);
});