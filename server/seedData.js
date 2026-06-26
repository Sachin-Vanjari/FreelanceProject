const Customer = require('./models/Customer');
const Enrollment = require('./models/Enrollment');
const Payment = require('./models/Payment');
const Receipt = require('./models/Receipt');

// Idempotent sample seed.
// Uses stable “source keys” via receiptId/enrollmentId/customers unique fields.
const seedData = async () => {
  const demoCustomerEmail = process.env.DEMO_CUSTOMER_EMAIL || 'demo.student@danceacademy.com';
  const demoCustomerPhone = process.env.DEMO_CUSTOMER_PHONE || '99999 12345';

  // If at least one demo customer exists, assume data was already seeded.
  const existingCustomer = await Customer.findOne({ email: demoCustomerEmail });
  if (existingCustomer) {
    console.log('Sample data already present. Skipping seedData.');
    return;
  }

  // Create a customer
  const customer = await Customer.create({
    fullName: 'Demo Student',
    email: demoCustomerEmail,
    phone: demoCustomerPhone,
    address: 'Demo Address, Dance City',
  });

  // Create an enrollment
  // Stable enrollmentId so it can’t duplicate.
  const enrollment = await Enrollment.create({
    enrollmentId: process.env.DEMO_ENROLLMENT_ID || `ENR-DEMO-001-${Date.now()}`,
    customer: customer._id,
    courseName: 'Hip-Hop Basics',
    batch: 'B-1',
    duration: '3 months',
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    fees: 6000,
  });

  // Create a payment (Paid)
  const payment = await Payment.create({
    enrollment: enrollment._id,
    paymentMode: 'UPI',
    status: 'Paid',
    amount: 6000,
    balance: 0,
    transactionId: 'DEMO-UPI-TRX-1001',
    reference: 'DEMO-REF-1001',
    transactionDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
  });

  // Create a receipt
  await Receipt.create({
    receiptId: process.env.DEMO_RECEIPT_ID || `EDC-DEMO-${Date.now()}-1001`,
    customer: customer._id,
    enrollment: enrollment._id,
    payment: payment._id,
    notes: 'Demo receipt for testing previous data display.',
    academyName: 'Elite Dance Classes',
    transactionDate: payment.transactionDate,
  });

  console.log('Seeded sample Customers/Enrollments/Payments/Receipts.');
};

module.exports = seedData;

