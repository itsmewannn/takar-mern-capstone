const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Doctor',
      required: true,
    },
    doctorName: { type: String, required: true },
    institution: { type: String, default: '' },
    doctorSchedule: { type: String, default: '' },
    userName: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    notes: { type: String, default: '' },
    document: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed'],
      default: 'pending',
    },
    // Simulasi Payment Gateway
    amount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: 'QRIS' },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    paidAt: { type: Date, default: null },
    // Hasil Evaluasi & Resep Gizi Dokter
    diagnosis: { type: String, default: '' },
    nutritionPlan: { type: String, default: '' },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
