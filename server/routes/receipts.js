const express = require('express');
const auth = require('../middleware/auth');
const Receipt = require('../models/Receipt');
const Customer = require('../models/Customer');
const Enrollment = require('../models/Enrollment');
const Payment = require('../models/Payment');

const router = express.Router();
router.use(auth);

router.post('/', async (req, res) => {
  try {
    const { customerId, enrollmentId, paymentId, notes } = req.body;
    const customer = await Customer.findById(customerId);
    const enrollment = await Enrollment.findById(enrollmentId);
    const payment = await Payment.findById(paymentId);
    if (!customer || !enrollment || !payment) return res.status(404).json({ message: 'Required data not found' });

    const receiptId = `EDC-${Date.now()}-${Math.floor(Math.random() * 9000) + 1000}`;
    const newReceipt = await Receipt.create({
      receiptId,
      customer: customerId,
      enrollment: enrollmentId,
      payment: paymentId,
      notes,
    });

    const receipt = await Receipt.findById(newReceipt._id)
      .populate('customer')
      .populate('enrollment')
      .populate('payment');

    res.json(receipt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const receipts = await Receipt.find()
      .populate('customer')
      .populate('enrollment')
      .populate('payment')
      .sort({ createdAt: -1 });
    res.json(receipts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { customerId, enrollmentId, paymentId, notes } = req.body;
    const receipt = await Receipt.findById(req.params.id);
    if (!receipt) return res.status(404).json({ message: 'Receipt not found' });

    if (customerId) {
      const customer = await Customer.findById(customerId);
      if (!customer) return res.status(404).json({ message: 'Customer not found' });
      receipt.customer = customerId;
    }

    if (enrollmentId) {
      const enrollment = await Enrollment.findById(enrollmentId);
      if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });
      receipt.enrollment = enrollmentId;
      receipt.customer = enrollment.customer;
    }

    if (paymentId) {
      const payment = await Payment.findById(paymentId);
      if (!payment) return res.status(404).json({ message: 'Payment not found' });
      receipt.payment = paymentId;
    }

    if (notes !== undefined) {
      receipt.notes = notes;
    }

    await receipt.save();
    const updatedReceipt = await Receipt.findById(receipt._id)
      .populate('customer')
      .populate('enrollment')
      .populate('payment');
    res.json(updatedReceipt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id)
      .populate('customer')
      .populate('enrollment')
      .populate('payment');
    if (!receipt) return res.status(404).json({ message: 'Receipt not found' });
    res.json(receipt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
