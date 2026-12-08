require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Hub = require('./models/Hub');

const SEED_HUBS = [
  {
    name: 'Ahmedabad Central Hub',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: true,
  },
  {
    name: 'Mumbai Western Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Surat South Hub',
    city: 'Surat',
    pincode: '395003',
    isOperational: true,
  },
  {
    name: 'Vadodara Maintenance Hub',
    city: 'Vadodara',
    pincode: '390001',
    isOperational: false,
  },
];

async function seedHubs() {
  await Hub.deleteMany({});
  const insertedHubs = await Hub.insertMany(SEED_HUBS);
  return insertedHubs;
}

async function runSeed() {
  try {
    await connectDB();
    const hubs = await seedHubs();
    console.log(`Seeded ${hubs.length} hubs successfully:`);
    hubs.forEach((hub) => {
      console.log(
        `- ${hub.name} (${hub.city}, ${hub.pincode}) | operational: ${hub.isOperational}`
      );
    });
  } catch (error) {
    console.error('Failed to seed hubs:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

if (require.main === module) {
  runSeed();
}

module.exports = {
  SEED_HUBS,
  seedHubs,
};
