const mongoose = require('mongoose');

const EnrollmentSchema = new mongoose.Schema({
  enrollmentId: {
    type: String,
    required: true,
    unique: true,
    default: () => `ENR-${Date.now()}-${Math.floor(Math.random() * 9000) + 1000}`,
  },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
  courseName: { type: String, required: true },
  batch: { type: String, required: true },
  duration: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  fees: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Enrollment', EnrollmentSchema);
