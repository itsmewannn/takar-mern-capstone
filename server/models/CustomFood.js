const mongoose = require('mongoose');

const customFoodSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    portion: {
      type: String,
      default: '1 Porsi',
      trim: true,
    },
    category: {
      type: String,
      enum: ['Karbohidrat', 'Lauk/Protein', 'Sayur', 'Buah/Snack', 'Minuman'],
      default: 'Lauk/Protein',
      required: true,
    },
    calories: {
      type: Number,
      required: true,
      min: 0,
    },
    protein: {
      type: Number,
      required: true,
      min: 0,
    },
    carbs: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    fat: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CustomFood', customFoodSchema);
