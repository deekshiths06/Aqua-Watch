require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || 'admin@aquawatch.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME || 'AquaWatch Admin';
  const phone = process.env.ADMIN_PHONE || '9000000000';

  const existingAdmin = await User.findOne({ email });

  if (existingAdmin) {
    if (existingAdmin.role !== 'admin') {
      existingAdmin.role = 'admin';
      await existingAdmin.save();
      console.log(`Existing user ${email} promoted to admin.`);
    } else {
      console.log(`Admin already exists for ${email}. No changes made.`);
    }
  } else {
    await User.create({ name, email, password, phone, role: 'admin' });
    console.log(`Admin account created for ${email}.`);
  }

  await mongoose.connection.close();
  process.exit(0);
};

seedAdmin().catch(async (error) => {
  console.error('Admin seeding failed:', error.message);
  await mongoose.connection.close();
  process.exit(1);
});
