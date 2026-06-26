const express = require('express');
const auth = require('../middleware/auth');
const Customer = require('../models/Customer');

const router = express.Router();
router.use(auth);

router.post('/', async (req, res) => {
  try {
    const { fullName, email, phone, address } = req.body;
    const existing = await Customer.findOne({ $or: [{ email }, { phone }] });
    if (existing) return res.status(400).json({ message: 'Customer with this email or phone already exists' });
    const customer = await Customer.create({ fullName, email, phone, address });
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const customers = await Customer.find().sort({ createdAt: -1 });
    res.json(customers);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { fullName, email, phone, address } = req.body;
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    if (email && email !== customer.email) {
      const emailExists = await Customer.findOne({ email });
      if (emailExists) return res.status(400).json({ message: 'Email already in use' });
    }
    if (phone && phone !== customer.phone) {
      const phoneExists = await Customer.findOne({ phone });
      if (phoneExists) return res.status(400).json({ message: 'Phone already in use' });
    }
    customer.fullName = fullName;
    customer.email = email;
    customer.phone = phone;
    customer.address = address;
    await customer.save();
    res.json(customer);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    await customer.deleteOne();
    res.json({ message: 'Customer deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
