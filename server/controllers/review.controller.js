const Review = require('../models/Review');
const CareRequest = require('../models/CareRequest');
const Offer = require('../models/Offer');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');
const { NOTIFICATION_TYPES } = require('../config/constants');
const { recalculateAvgRating, recalculateTrustScore, checkAndAwardBadges } = require('../utils/trustScore');
const Notification = require('../models/Notification');

const createReview = async (req, res, next) => {
  try {
    const { exchangeId, rating, comment } = req.body;

    const request = await CareRequest.findById(exchangeId);
    if (!request) return next(ApiError.notFound('Exchange not found'));
    if (request.status !== 'Completed') {
      return next(ApiError.badRequest('Can only review completed exchanges'));
    }

    let reviewerRole;
    let revieweeId;

    if (request.posterId.toString() === req.user.userId) {
      reviewerRole = 'Poster';
      if (!request.acceptedOffer) return next(ApiError.badRequest('No accepted offer found'));
      const offer = await Offer.findById(request.acceptedOffer);
      revieweeId = offer.offererId;
    } else {
      const offer = await Offer.findOne({ requestId: exchangeId, offererId: req.user.userId, status: 'Accepted' });
      if (!offer) return next(ApiError.forbidden('You are not involved in this exchange'));
      reviewerRole = 'Caretaker';
      revieweeId = request.posterId;
    }

    const existingReview = await Review.findOne({ exchangeId, reviewerId: req.user.userId });
    if (existingReview) {
      return next(ApiError.conflict('You have already reviewed this exchange'));
    }

    const review = await Review.create({
      exchangeId,
      reviewerId: req.user.userId,
      revieweeId,
      rating,
      comment,
      roleOfReviewer: reviewerRole
    });

    await recalculateAvgRating(revieweeId);
    await recalculateTrustScore(revieweeId);
    const badgeResult = await checkAndAwardBadges(revieweeId);

    await Notification.create({
      userId: revieweeId,
      type: NOTIFICATION_TYPES.NEW_REVIEW,
      title: 'New Review Received',
      message: `You received a ${rating}-star review from ${reviewerRole === 'Poster' ? 'the request poster' : 'the caretaker'}.`,
      relatedId: exchangeId,
      relatedType: 'Review'
    });

    logger.info(`Review created: ${review._id} for exchange ${exchangeId}`);
    ApiResponse.success(res, review, 'Review submitted successfully. Reviews cannot be edited.', 201);
  } catch (error) {
    next(error);
  }
};

const getUserReviews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ revieweeId: req.params.userId, isRemoved: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reviewerId', 'name profilePhoto')
        .populate('exchangeId', 'careType startDate endDate')
        .lean(),
      Review.countDocuments({ revieweeId: req.params.userId, isRemoved: false })
    ]);

    ApiResponse.paginated(res, reviews, {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total
    });
  } catch (error) {
    next(error);
  }
};

const getExchangeReviews = async (req, res, next) => {
  try {
    const request = await CareRequest.findById(req.params.exchangeId);
    if (!request) return next(ApiError.notFound('Exchange not found'));

    const isPoster = request.posterId.toString() === req.user.userId;
    const isCaretaker = !!(await Offer.findOne({
      requestId: req.params.exchangeId,
      offererId: req.user.userId,
      status: 'Accepted'
    }));

    if (!isPoster && !isCaretaker) {
      return next(ApiError.forbidden('You are not involved in this exchange'));
    }

    const reviews = await Review.find({ exchangeId: req.params.exchangeId, isRemoved: false })
      .populate('reviewerId', 'name profilePhoto')
      .lean();

    ApiResponse.success(res, reviews);
  } catch (error) {
    next(error);
  }
};

module.exports = { createReview, getUserReviews, getExchangeReviews };
