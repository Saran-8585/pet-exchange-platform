const { body } = require('express-validator');
const { SPECIES, GENDERS, SIZES, FRIENDLY_WITH } = require('../config/constants');

const createPet = [
  body('name')
    .trim()
    .notEmpty().withMessage('Pet name is required')
    .isLength({ min: 1, max: 50 }).withMessage('Name must be 1-50 characters'),
  body('species')
    .trim()
    .notEmpty().withMessage('Species is required')
    .isIn(SPECIES).withMessage(`Species must be one of: ${SPECIES.join(', ')}`),
  body('breed')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Breed too long'),
  body('age')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 30 }).withMessage('Age must be 0-30'),
  body('gender')
    .optional()
    .isIn(GENDERS).withMessage('Invalid gender'),
  body('size')
    .optional({ values: 'falsy' })
    .isIn(SIZES).withMessage(`Size must be one of: ${SIZES.join(', ')}`),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('specialNeeds')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Special needs too long'),
  body('vaccinated')
    .optional()
    .isBoolean().withMessage('Vaccinated must be boolean'),
  body('friendlyWith')
    .optional()
    .isArray().withMessage('Friendly with must be an array')
    .custom((arr) => {
      if (!arr.every(v => FRIENDLY_WITH.includes(v))) {
        throw new Error(`Must be one of: ${FRIENDLY_WITH.join(', ')}`);
      }
      return true;
    })
];

const updatePet = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 }).withMessage('Name must be 1-50 characters'),
  body('species')
    .optional()
    .trim()
    .isIn(SPECIES).withMessage(`Species must be one of: ${SPECIES.join(', ')}`),
  body('breed')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Breed too long'),
  body('age')
    .optional({ values: 'falsy' })
    .isInt({ min: 0, max: 30 }).withMessage('Age must be 0-30'),
  body('gender')
    .optional()
    .isIn(GENDERS).withMessage('Invalid gender'),
  body('size')
    .optional({ values: 'falsy' })
    .isIn(SIZES).withMessage(`Size must be one of: ${SIZES.join(', ')}`),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),
  body('specialNeeds')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Special needs too long'),
  body('vaccinated')
    .optional()
    .isBoolean().withMessage('Vaccinated must be boolean'),
  body('friendlyWith')
    .optional()
    .isArray().withMessage('Friendly with must be an array')
    .custom((arr) => {
      if (!arr.every(v => FRIENDLY_WITH.includes(v))) {
        throw new Error(`Must be one of: ${FRIENDLY_WITH.join(', ')}`);
      }
      return true;
    })
];

module.exports = { createPet, updatePet };
