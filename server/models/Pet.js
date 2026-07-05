const mongoose = require('mongoose');
const { SPECIES, GENDERS, SIZES, FRIENDLY_WITH } = require('../config/constants');

const petSchema = new mongoose.Schema({
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Pet name is required'],
    trim: true,
    minlength: [1, 'Name must be at least 1 character'],
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  species: {
    type: String,
    required: [true, 'Species is required'],
    enum: {
      values: SPECIES,
      message: 'Species must be one of: ' + SPECIES.join(', ')
    }
  },
  breed: { type: String, trim: true },
  age: {
    type: Number,
    min: [0, 'Age cannot be negative'],
    max: [30, 'Age cannot exceed 30 years']
  },
  gender: { type: String, enum: GENDERS, default: 'Unknown' },
  size: {
    type: String,
    enum: SIZES,
    validate: {
      validator: function (v) {
        if (!v) return true;
        return ['Dog', 'Cat'].includes(this.species);
      },
      message: 'Size is only applicable for dogs and cats'
    }
  },
  photos: {
    type: [String],
    validate: {
      validator: function (arr) { return arr.length <= 4; },
      message: 'Maximum 4 photos allowed'
    }
  },
  description: { type: String, maxlength: 500, trim: true },
  specialNeeds: { type: String, trim: true },
  vaccinated: { type: Boolean, default: false },
  friendlyWith: [{ type: String, enum: FRIENDLY_WITH }],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

petSchema.index({ ownerId: 1, isActive: 1 });
petSchema.index({ species: 1 });
petSchema.index({ isActive: 1 });

module.exports = mongoose.model('Pet', petSchema);
