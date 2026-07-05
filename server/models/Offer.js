const mongoose = require('mongoose');
const { OFFER_STATUSES } = require('../config/constants');

const offerSchema = new mongoose.Schema({
  requestId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'CareRequest',
    required: true
  },
  offererId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    minlength: [30, 'Message must be at least 30 characters'],
    maxlength: [500, 'Message cannot exceed 500 characters'],
    trim: true
  },
  status: {
    type: String,
    enum: OFFER_STATUSES,
    default: 'Pending'
  }
}, { timestamps: true });

offerSchema.index({ requestId: 1, offererId: 1 }, { unique: true });
offerSchema.index({ requestId: 1, status: 1 });
offerSchema.index({ offererId: 1 });

module.exports = mongoose.model('Offer', offerSchema);
