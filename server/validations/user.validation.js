const { body } = require('express-validator');

const updateProfile = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('Name can only contain letters, spaces, hyphens and apostrophes'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[6-9]\d{9}$/).withMessage('Enter a valid Indian mobile number (10 digits starting with 6-9)'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Bio cannot exceed 300 characters'),
  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('City too long'),
  body('neighbourhood')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Neighbourhood too long')
];

module.exports = { updateProfile };
