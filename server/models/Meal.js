const mongoose = require('mongoose');

const mealSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foodName: { type: String, required: true, trim: true },
    calories: { type: Number, required: true },
    protein: { type: Number, required: true },
    carbs: { type: Number, default: null },
    fat: { type: Number, default: null },
    portions: { type: Number, default: 1 },
    category: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    date: { type: String, required: true }, // Format: YYYY-MM-DD
  },
  { timestamps: true }
);

module.exports = mongoose.model('Meal', mealSchema);
