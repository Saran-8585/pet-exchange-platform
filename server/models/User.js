const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { BADGES } = require('../config/constants');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    select: false
  },
  phone: { type: String, trim: true },
  city: { type: String, trim: true },
  neighbourhood: { type: String, trim: true },
  bio: { type: String, maxlength: 300, trim: true },
  profilePhoto: { type: String, default: null },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  isEmailVerified: { type: Boolean, default: false },
  emailVerificationToken: { type: String, select: false },
  emailVerificationExpiry: { type: Date, select: false },
  resendVerificationCount: { type: Number, default: 0 },
  resendVerificationLastAt: Date,
  isNeighborVerified: { type: Boolean, default: false },
  isSuspended: { type: Boolean, default: false },
  suspendedReason: String,
  suspendedAt: Date,
  isDeleted: { type: Boolean, default: false },
  deletedAt: Date,
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  lastLoginAt: Date,
  trustScore: { type: Number, default: 50, min: 0, max: 100 },
  badges: [String],
  avgRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
  totalExchanges: { type: Number, default: 0 },
  passwordResetOTP: { type: String, select: false },
  passwordResetExpiry: { type: Date, select: false },
  passwordChangedAt: Date
}, { timestamps: true });

userSchema.index({ city: 1 });
userSchema.index({ neighbourhood: 1 });
userSchema.index({ isSuspended: 1 });
userSchema.index({ isDeleted: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailVerificationToken;
  delete obj.emailVerificationExpiry;
  delete obj.passwordResetOTP;
  delete obj.passwordResetExpiry;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
