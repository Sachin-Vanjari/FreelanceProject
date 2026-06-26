const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  enrollment: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
  paymentMode: { type: String, enum: ['Cash', 'UPI', 'Card', 'Bank Transfer'], required: true },
  status: { type: String, enum: ['Paid', 'Pending', 'Partial'], required: true },
  amount: { type: Number, required: true },
  balance: { type: Number, default: 0 },
  transactionId: { type: String },
  reference: { type: String },
  transactionDate: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Payment', PaymentSchema);
