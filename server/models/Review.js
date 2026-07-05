const mongoose = require('mongoose');
const { REVIEW_ROLES } = require('../config/constants');

const reviewSchema = new mongoose.Schema({
  exchangeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CareRequest',
    required: true
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  revieweeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5'],
    validate: {
      validator: Number.isInteger,
      message: 'Rating must be an integer'
    }
  },
  comment: {
    type: String,
    required: [true, 'Comment is required'],
    minlength: [10, 'Comment must be at least 10 characters'],
    maxlength: [300, 'Comment cannot exceed 300 characters'],
    trim: true
  },
  roleOfReviewer: {
    type: String,
    enum: {
      values: REVIEW_ROLES,
      message: 'Invalid reviewer role'
    },
    required: true
  },
  isRemoved: { type: Boolean, default: false },
  removedReason: String
}, { timestamps: true });

reviewSchema.index({ exchangeId: 1, reviewerId: 1 }, { unique: true });
reviewSchema.index({ revieweeId: 1 });
reviewSchema.index({ reviewerId: 1 });

module.exports = mongoose.model('Review', reviewSchema);
