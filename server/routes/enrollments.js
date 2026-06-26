const express = require('express');
const auth = require('../middleware/auth');
const Enrollment = require('../models/Enrollment');
const Customer = require('../models/Customer');
const Payment = require('../models/Payment');
const Receipt = require('../models/Receipt');

const router = express.Router();
router.use(auth);

router.post('/', async (req, res) => {
  try {
    const { customerId, courseName, batch, duration, startDate, fees, payment } = req.body;
    const customer = await Customer.findById(customerId);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });

    const today = new Date();
    const activeEnrollment = await Enrollment.findOne({
      customer: customerId,
      endDate: { $gte: today },
    });

    if (activeEnrollment) {
      return res.status(400).json({ message: 'Customer already has an active enrollment' });
    }

    const start = new Date(startDate);

    // duration comes from UI like: "1 month", "3 months", etc.
    // Make parsing more robust to prevent wrong endDate that can block new enrollments.
    const durationText = String(duration || '');
    const match = durationText.match(/(\d+)\s*(month|months)/i);
    const months = match ? Number(match[1]) : 1;

    const end = new Date(start);
    end.setMonth(end.getMonth() + months);


    const enrollment = await Enrollment.create({
      customer: customerId,
      courseName,
      batch,
      duration,
      startDate: start,
      endDate: end,
      fees,
    });

    let savedReceipt = null;
    if (payment && Number(payment.amount) > 0) {
      const onlineModes = ['UPI', 'Card', 'Bank Transfer'];
      if (onlineModes.includes(payment.paymentMode) && !payment.transactionId) {
        return res.status(400).json({ message: 'Transaction ID is required for online payments' });
      }

      const balance = payment.status === 'Partial'
        ? Math.max(enrollment.fees - Number(payment.amount), 0)
        : payment.status === 'Pending'
          ? enrollment.fees
          : Math.max(enrollment.fees - Number(payment.amount), 0);

      const paymentRecord = await Payment.create({
        enrollment: enrollment._id,
        paymentMode: payment.paymentMode,
        status: payment.status,
        amount: payment.amount,
        balance,
        transactionId: payment.transactionId,
        reference: payment.reference,
      });

      const receiptId = `EDC-${Date.now()}-${Math.floor(Math.random() * 9000) + 1000}`;
      const receipt = await Receipt.create({
        receiptId,
        customer: customerId,
        enrollment: enrollment._id,
        payment: paymentRecord._id,
        notes: payment.notes || '',
      });

      savedReceipt = await Receipt.findById(receipt._id)
        .populate('customer')
        .populate('enrollment')
        .populate('payment');
    }

    const responsePayload = savedReceipt ? { enrollment, receipt: savedReceipt } : { enrollment };
    res.json(responsePayload);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const enrollments = await Enrollment.find().populate('customer').sort({ createdAt: -1 });
    res.json(enrollments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });
    const { courseName, batch, duration, startDate, fees } = req.body;
    enrollment.courseName = courseName;
    enrollment.batch = batch;
    enrollment.duration = duration;
    enrollment.fees = fees;
    enrollment.startDate = new Date(startDate);
    const months = Number(duration.match(/\d+/)?.[0] || 1);
    const end = new Date(enrollment.startDate);
    end.setMonth(end.getMonth() + months);
    enrollment.endDate = end;
    await enrollment.save();
    res.json(enrollment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const enrollment = await Enrollment.findById(req.params.id);
    if (!enrollment) return res.status(404).json({ message: 'Enrollment not found' });
    await enrollment.remove();
    res.json({ message: 'Enrollment removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
