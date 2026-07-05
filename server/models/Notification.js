const mongoose = require('mongoose');
const { NOTIFICATION_TYPES } = require('../config/constants');

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: Object.values(NOTIFICATION_TYPES)
  },
  title: { type: String, required: true },
  message: { type: String, required: true },
  relatedId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },
  relatedType: {
    type: String,
    enum: ['CareRequest', 'Offer', 'Review'],
    required: true
  },
  isRead: { type: Boolean, default: false },
  isDeleted: { type: Boolean, default: false }
}, { timestamps: true });

notificationSchema.index({ userId: 1, isRead: 1, isDeleted: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
