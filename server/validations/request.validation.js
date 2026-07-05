const { body } = require('express-validator');
const { CARETYPES, URGENCY, EXCHANGE_TYPES } = require('../config/constants');

const createRequest = [
  body('petId')
    .notEmpty().withMessage('Pet is required')
    .isMongoId().withMessage('Invalid pet ID'),
  body('careType')
    .isArray({ min: 1 }).withMessage('At least one care type is required')
    .custom((arr) => {
      if (!arr.every(v => CARETYPES.includes(v))) {
        throw new Error(`Care type must be one of: ${CARETYPES.join(', ')}`);
      }
      return true;
    }),
  body('startDate')
    .notEmpty().withMessage('Start date is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(value) < today) {
        throw new Error('Start date must be today or a future date');
      }
      return true;
    }),
  body('endDate')
    .notEmpty().withMessage('End date is required')
    .isISO8601().withMessage('Invalid date format')
    .custom((value, { req }) => {
      if (new Date(value) < new Date(req.body.startDate)) {
        throw new Error('End date must be on or after start date');
      }
      return true;
    }),
  body('startTime')
    .optional()
    .trim(),
  body('description')
    .trim()
    .notEmpty().withMessage('Description is required')
    .isLength({ min: 20, max: 1000 }).withMessage('Description must be 20-1000 characters'),
  body('exchangeType')
    .trim()
    .notEmpty().withMessage('Exchange type is required')
    .isIn(EXCHANGE_TYPES).withMessage('Invalid exchange type'),
  body('whatIOffer')
    .trim()
    .notEmpty().withMessage('What you offer is required')
    .isLength({ min: 10, max: 300 }).withMessage('What you offer must be 10-300 characters'),
  body('urgency')
    .optional()
    .isIn(URGENCY).withMessage('Invalid urgency level'),
  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('City too long'),
  body('neighbourhood')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Neighbourhood too long')
];

const updateRequest = [
  body('careType')
    .optional()
    .isArray({ min: 1 }).withMessage('At least one care type is required')
    .custom((arr) => {
      if (!arr.every(v => CARETYPES.includes(v))) {
        throw new Error(`Care type must be one of: ${CARETYPES.join(', ')}`);
      }
      return true;
    }),
  body('startDate')
    .optional()
    .isISO8601().withMessage('Invalid date format')
    .custom((value) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(value) < today) {
        throw new Error('Start date must be today or a future date');
      }
      return true;
    }),
  body('endDate')
    .optional()
    .isISO8601().withMessage('Invalid date format')
    .custom((value, { req }) => {
      if (req.body.startDate && new Date(value) < new Date(req.body.startDate)) {
        throw new Error('End date must be on or after start date');
      }
      return true;
    }),
  body('description')
    .optional()
    .trim()
    .isLength({ min: 20, max: 1000 }).withMessage('Description must be 20-1000 characters'),
  body('exchangeType')
    .optional()
    .isIn(EXCHANGE_TYPES).withMessage('Invalid exchange type'),
  body('whatIOffer')
    .optional()
    .trim()
    .isLength({ min: 10, max: 300 }).withMessage('What you offer must be 10-300 characters'),
  body('urgency')
    .optional()
    .isIn(URGENCY).withMessage('Invalid urgency level')
];

const createOffer = [
  body('requestId')
    .notEmpty().withMessage('Request ID is required')
    .isMongoId().withMessage('Invalid request ID'),
  body('message')
    .trim()
    .notEmpty().withMessage('Message is required')
    .isLength({ min: 30, max: 500 }).withMessage('Message must be 30-500 characters')
];

module.exports = { createRequest, updateRequest, createOffer };
