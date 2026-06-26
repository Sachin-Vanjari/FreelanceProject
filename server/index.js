const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const customerRoutes = require('./routes/customers');
const enrollmentRoutes = require('./routes/enrollments');
const paymentRoutes = require('./routes/payments');
const receiptRoutes = require('./routes/receipts');
const seedAdmin = require('./seedAdmin');
const seedData = require('./seedData');


dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

connectDB();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/receipts', receiptRoutes);

app.get('/', (req, res) => res.send({ message: 'Dance Academy API is running' }));

app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT}`);
  await seedAdmin();
  await seedData();
});

