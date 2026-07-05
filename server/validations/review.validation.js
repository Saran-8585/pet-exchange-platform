const { body } = require('express-validator');

const createReviewRules = [
  body('exchangeId')
    .notEmpty().withMessage('Exchange ID is required')
    .isMongoId().withMessage('Invalid exchange ID'),
  body('rating')
    .notEmpty().withMessage('Rating is required')
    .isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('comment')
    .notEmpty().withMessage('Comment is required')
    .isLength({ min: 10, max: 500 }).withMessage('Comment must be between 10 and 500 characters')
];

module.exports = { createReviewRules };
