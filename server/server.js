
if (process.platform === 'win32') {
  const dns = require('node:dns');
  dns.setServers(['8.8.8.8', '1.1.1.1']); 
}


require('dotenv').config(); 
const mongoose = require('mongoose');
const app = require('./app');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set in .env and be at least 32 characters long');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Could not start the server:', error.message);
    process.exit(1);
  }
}

start();