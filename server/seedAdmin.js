const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');

const seedAdmin = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@danceacademy.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'dance1234';

    const existing = await Admin.findOne({ email: adminEmail });
    if (!existing) {
      const salt = await bcrypt.genSalt(10);
      const hashed = await bcrypt.hash(adminPassword, salt);
      await Admin.create({ email: adminEmail, password: hashed });
      console.log(`Seeded admin: ${adminEmail}`);
    }
  } catch (error) {
    console.error('Admin seed failed:', error.message);
  }
};

module.exports = seedAdmin;
