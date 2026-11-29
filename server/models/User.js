const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  message: { type: String, required: true },
  type: { type: String, default: 'info' },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    phone: { type: String, default: '' },
    avatar: { type: String, default: '' },
    role: {
      type: String,
      enum: ['user', 'doctor', 'admin'],
      default: 'user',
    },
    notifications: [notificationSchema],
    // Profil Nutrisi TAKAR
    weight: { type: Number, default: 65 },
    height: { type: Number, default: 170 },
    gender: { type: String, enum: ['male', 'female'], default: 'male' },
    program: {
      type: String,
      enum: ['Cutting', 'Bulking', 'Rekomposisi'],
      default: 'Rekomposisi',
    },
    targetCalories: { type: Number, default: 2200 },
    targetProtein: { type: Number, default: 130 },
    currentStreak: { type: Number, default: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
