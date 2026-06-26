const express = require('express');
const auth = require('../middleware/auth');
const Payment = require('../models/Payment');
const Enrollment = require('../models/Enrollment');

const router = express.Router();
router.use(auth);

router.post('/', async (req, res) => {
  try {
    const { enrollmentId, paymentMode, status, amount, transactionId, reference } = req.body;
    const enrollment = await Enrollment.findById(enrollmentId);
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });

    const onlineModes = ['UPI', 'Card', 'Bank Transfer'];
    if (onlineModes.includes(paymentMode) && !transactionId) {
      return res.status(400).json({ message: 'Transaction ID is required for online payments' });
    }

    const balance = status === 'Partial'
      ? Math.max(enrollment.fees - amount, 0)
      : status === 'Pending'
        ? enrollment.fees
        : Math.max(enrollment.fees - amount, 0);

    const payment = await Payment.create({
      enrollment: enrollmentId,
      paymentMode,
      status,
      amount,
      balance,
      transactionId,
      reference,
    });
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.enrollmentId) filter.enrollment = req.query.enrollmentId;
    const payments = await Payment.find(filter)
      .populate({ path: 'enrollment', populate: 'customer' })
      .sort({ transactionDate: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    const { paymentMode, status, amount, transactionId, reference } = req.body;

    const onlineModes = ['UPI', 'Card', 'Bank Transfer'];
    if (onlineModes.includes(paymentMode) && !transactionId) {
      return res.status(400).json({ message: 'Transaction ID is required for online payments' });
    }

    const enrollment = await Enrollment.findById(payment.enrollment);
    const fees = enrollment ? enrollment.fees : 0;

    payment.paymentMode = paymentMode;
    payment.status = status;
    payment.amount = amount;
    payment.transactionId = transactionId;
    payment.reference = reference;
    payment.balance = status === 'Partial'
      ? Math.max(fees - amount, 0)
      : status === 'Pending'
        ? fees
        : Math.max(fees - amount, 0);

    await payment.save();
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
