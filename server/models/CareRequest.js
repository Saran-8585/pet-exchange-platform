const mongoose = require('mongoose');
const { CARETYPES, URGENCY, REQUEST_STATUSES, EXCHANGE_TYPES } = require('../config/constants');

const careRequestSchema = new mongoose.Schema({
  posterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  petId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pet',
    required: true
  },
  careType: [{
    type: String,
    enum: {
      values: CARETYPES,
      message: 'Invalid care type'
    }
  }],
  startDate: {
    type: Date,
    required: [true, 'Start date is required']
  },
  endDate: {
    type: Date,
    required: [true, 'End date is required']
  },
  startTime: String,
  duration: Number,
  description: {
    type: String,
    required: [true, 'Description is required'],
    minlength: [20, 'Description must be at least 20 characters'],
    maxlength: [1000, 'Description cannot exceed 1000 characters'],
    trim: true
  },
  exchangeType: {
    type: String,
    enum: {
      values: EXCHANGE_TYPES,
      message: 'Invalid exchange type'
    },
    required: true
  },
  whatIOffer: {
    type: String,
    required: [true, 'Please describe what you offer in return'],
    minlength: [10, 'Must be at least 10 characters'],
    maxlength: [300, 'Cannot exceed 300 characters'],
    trim: true
  },
  urgency: {
    type: String,
    enum: {
      values: URGENCY,
      message: 'Invalid urgency level'
    },
    default: 'Normal'
  },
  status: {
    type: String,
    enum: REQUEST_STATUSES,
    default: 'Open'
  },
  acceptedOffer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Offer',
    default: null
  },
  neighbourhood: { type: String, trim: true },
  city: { type: String, trim: true },
  viewCount: { type: Number, default: 0 },
  adminRemoved: { type: Boolean, default: false },
  expiresAt: Date
}, { timestamps: true });

careRequestSchema.index({ status: 1, startDate: 1 });
careRequestSchema.index({ posterId: 1, status: 1 });
careRequestSchema.index({ city: 1, neighbourhood: 1 });
careRequestSchema.index({ urgency: 1 });
careRequestSchema.index({ description: 'text', whatIOffer: 'text' },
  { default_language: 'none', collation: { locale: 'en', strength: 2 } }
);

careRequestSchema.pre('save', function (next) {
  if (this.startDate && this.endDate) {
    this.duration = Math.ceil(
      (new Date(this.endDate) - new Date(this.startDate)) / (1000 * 60 * 60 * 24)
    ) + 1;
    this.expiresAt = new Date(this.startDate);
  }
  if (this.isModified('startDate') && this.startDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (this.startDate < today) {
      if (this.status === 'Open') this.status = 'Expired';
    }
  }
  next();
});

module.exports = mongoose.model('CareRequest', careRequestSchema, 'carerequests');
