require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Customer = require('./models/Customer');

const shouldResetPassword = process.argv.includes('--reset');

async function upsertUser({ name, email, password, phone, role }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await Customer.findOne({ email: normalizedEmail }).select(
    '+password'
  );

  if (existing) {
    if (shouldResetPassword) {
      existing.password = await bcrypt.hash(password, 10);
      existing.role = role;
      await existing.save();
      console.log(`Updated password & role (${role}) for: ${normalizedEmail}`);
    } else {
      const passwordMatches = await bcrypt.compare(password, existing.password);
      console.log(
        `Account already exists: ${normalizedEmail} (role: ${existing.role}, passwordMatches: ${passwordMatches})`
      );
    }
    return existing;
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const created = await Customer.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    phone,
    role,
  });
  console.log(`Created account: ${created.email} (role: ${created.role})`);
  return created;
}

async function run() {
  try {
    await connectDB();

    const customerEmail =
      process.env.SEED_CUSTOMER_EMAIL || 'citizen.rahul@example.com';
    const customerPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Rahul@123';

    await upsertUser({
      name: 'Rahul',
      email: customerEmail,
      password: customerPassword,
      phone: '9876543210',
      role: 'customer',
    });

    const agentEmail = process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com';
    const agentPassword = process.env.SEED_AGENT_PASSWORD || 'Agent@123';

    await upsertUser({
      name: 'SwiftParcel Agent',
      email: agentEmail,
      password: agentPassword,
      phone: '9999999999',
      role: 'agent',
    });
  } catch (error) {
    console.error('Failed to seed users:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
}

if (require.main === module) {
  run();
}
