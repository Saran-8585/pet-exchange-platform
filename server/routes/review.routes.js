const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createReviewRules } = require('../validations/review.validation');

router.post('/', verifyToken, createReviewRules, validate, reviewController.createReview);
router.get('/user/:userId', reviewController.getUserReviews);
router.get('/exchange/:exchangeId', verifyToken, reviewController.getExchangeReviews);

module.exports = router;
