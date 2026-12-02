
if (process.platform === 'win32') {
  require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
}

require('dotenv').config();
const mongoose = require('mongoose');
const Society = require('../models/Society');

const societies = [
  { name: 'ACCP Club', description: 'Art, calligraphy, crochet and painting: exhibitions, sketching workshops, murals and digital art sessions.' },
  { name: 'Music Club', description: 'A home for singers, instrumentalists and composers: jam sessions, talent shows and live performances.' },
  { name: 'Dramatics Club', description: 'Theatre, acting, scriptwriting and stage production.' },
  { name: 'Media Club', description: 'Covers university events and builds skills in photography, videography, journalism and digital content.' },
  { name: 'CSP Club', description: 'Community Support Programme: community and social impact drives, such as iftar drives and awareness campaigns.' },
  { name: 'Debating Club', description: 'Public speaking, critical thinking, debates and Model United Nations (MUN) conferences.' },
  { name: 'EMC', description: 'Event Management Club: plans and runs events across campus.' },
  { name: 'CBS', description: 'Character Building Society: leadership, ethical values and personal development.' },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);

  for (const society of societies) {
    const result = await Society.updateOne(
      { name: society.name },
      { $setOnInsert: { description: society.description } },
      { upsert: true }
    );
    console.log(result.upsertedCount ? 'Created:' : 'Already exists:', society.name);
  }

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error('Seeding failed:', error.message);
  process.exit(1);
});