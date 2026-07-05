const User = require('../models/User');
const Pet = require('../models/Pet');
const CareRequest = require('../models/CareRequest');
const Review = require('../models/Review');
const Offer = require('../models/Offer');
const RefreshToken = require('../models/RefreshToken');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');
const sendEmail = require('../utils/sendEmail');
const { NOTIFICATION_TYPES } = require('../config/constants');
const { recalculateTrustScore, checkAndAwardBadges, recalculateAvgRating } = require('../utils/trustScore');

const getStats = async (req, res, next) => {
  try {
    const [
      totalUsers, verifiedUsers, suspendedUsers, totalPets,
      totalRequests, openRequests, inProgressRequests,
      completedRequests, cancelledRequests, expiredRequests,
      totalReviews, newSignupsThisWeek, newSignupsThisMonth
    ] = await Promise.all([
      User.countDocuments({ isDeleted: false }),
      User.countDocuments({ isDeleted: false, isEmailVerified: true }),
      User.countDocuments({ isDeleted: false, isSuspended: true }),
      Pet.countDocuments({ isActive: true }),
      CareRequest.countDocuments(),
      CareRequest.countDocuments({ status: 'Open' }),
      CareRequest.countDocuments({ status: 'In Progress' }),
      CareRequest.countDocuments({ status: 'Completed' }),
      CareRequest.countDocuments({ status: 'Cancelled' }),
      CareRequest.countDocuments({ status: 'Expired' }),
      Review.countDocuments({ isRemoved: false }),
      User.countDocuments({
        isDeleted: false,
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }),
      User.countDocuments({
        isDeleted: false,
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
      })
    ]);

    const totalExchanges = completedRequests;

    const ratingResult = await Review.aggregate([
      { $match: { isRemoved: false } },
      { $group: { _id: null, avg: { $avg: '$rating' } } }
    ]);
    const avgPlatformRating = ratingResult.length > 0 ? Math.round(ratingResult[0].avg * 10) / 10 : 0;

    const uniqueCities = await User.distinct('city', { city: { $ne: '', $exists: true }, isDeleted: false });

    ApiResponse.success(res, {
      users: { total: totalUsers, verified: verifiedUsers, suspended: suspendedUsers },
      pets: totalPets,
      requests: {
        total: totalRequests,
        open: openRequests,
        inProgress: inProgressRequests,
        completed: completedRequests,
        cancelled: cancelledRequests,
        expired: expiredRequests
      },
      completedExchanges: totalExchanges,
      reviews: { total: totalReviews, avgRating: avgPlatformRating },
      signups: { thisWeek: newSignupsThisWeek, thisMonth: newSignupsThisMonth },
      cities: uniqueCities.length
    });
  } catch (error) {
    next(error);
  }
};

const listUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = { isDeleted: false };
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } }
      ];
    }
    if (req.query.isVerified === 'true') filter.isEmailVerified = true;
    if (req.query.isVerified === 'false') filter.isEmailVerified = false;
    if (req.query.isSuspended === 'true') filter.isSuspended = true;
    if (req.query.isSuspended === 'false') filter.isSuspended = false;
    if (req.query.role) filter.role = req.query.role;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordChangedAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter)
    ]);

    ApiResponse.paginated(res, users, {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total
    });
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).lean();
    if (!user || user.isDeleted) return next(ApiError.notFound('User not found'));

    const stats = await Promise.all([
      CareRequest.countDocuments({ posterId: user._id }),
      CareRequest.countDocuments({ posterId: user._id, status: 'Completed' }),
      Offer.countDocuments({ offererId: user._id }),
      Pet.countDocuments({ ownerId: user._id, isActive: true }),
      Review.countDocuments({ revieweeId: user._id, isRemoved: false })
    ]);

    ApiResponse.success(res, {
      ...user,
      requestCount: stats[0],
      completedExchanges: stats[1],
      offerCount: stats[2],
      activePets: stats[3],
      reviewCount: stats[4]
    });
  } catch (error) {
    next(error);
  }
};

const suspendUser = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) return next(ApiError.notFound('User not found'));
    if (user.role === 'admin') return next(ApiError.badRequest('Cannot suspend admin accounts'));

    user.isSuspended = true;
    user.suspendedReason = reason || 'Violation of community guidelines';
    user.suspendedAt = new Date();
    await user.save({ validateBeforeSave: false });

    await RefreshToken.updateMany(
      { userId: user._id, isRevoked: false },
      { isRevoked: true }
    );

    await Notification.create({
      userId: user._id,
      type: NOTIFICATION_TYPES.ACCOUNT_SUSPENDED,
      title: 'Account Suspended',
      message: `Your account has been suspended. Reason: ${user.suspendedReason}`,
      relatedId: user._id,
      relatedType: 'CareRequest'
    });

    try {
      await sendEmail({
        to: user.email,
        subject: 'Account Suspended - PetExchange',
        html: `<p>Your PetExchange account has been suspended.</p><p>Reason: ${user.suspendedReason}</p>`
      });
    } catch (e) { /* ignore */ }

    logger.info(`User suspended: ${user._id} reason: ${reason}`);
    ApiResponse.success(res, null, 'User suspended successfully');
  } catch (error) {
    next(error);
  }
};

const unsuspendUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) return next(ApiError.notFound('User not found'));

    user.isSuspended = false;
    user.suspendedReason = undefined;
    user.suspendedAt = undefined;
    await user.save({ validateBeforeSave: false });

    logger.info(`User unsuspended: ${user._id}`);
    ApiResponse.success(res, null, 'User unsuspended successfully');
  } catch (error) {
    next(error);
  }
};

const verifyNeighbor = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.isDeleted) return next(ApiError.notFound('User not found'));

    user.isNeighborVerified = true;
    if (!user.badges.includes('Trusted Neighbor')) {
      user.badges.push('Trusted Neighbor');
    }
    await user.save({ validateBeforeSave: false });

    await recalculateTrustScore(user._id);

    logger.info(`User verified as neighbor: ${user._id}`);
    ApiResponse.success(res, null, 'User verified as trusted neighbor');
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return next(ApiError.notFound('User not found'));
    if (user.role === 'admin') return next(ApiError.badRequest('Cannot delete admin accounts'));

    const [exchangeCount, reviewCount] = await Promise.all([
      CareRequest.countDocuments({ posterId: user._id }),
      Review.countDocuments({ revieweeId: user._id })
    ]);

    if (exchangeCount === 0 && reviewCount === 0) {
      await User.findByIdAndDelete(user._id);
      await Pet.deleteMany({ ownerId: user._id });
      await Offer.deleteMany({ offererId: user._id });
      await Notification.deleteMany({ userId: user._id });
      await RefreshToken.deleteMany({ userId: user._id });
      logger.info(`User hard-deleted: ${user._id}`);
      ApiResponse.success(res, null, 'User permanently deleted');
    } else {
      user.name = 'Deleted User';
      user.email = `deleted_${user._id}@deleted.com`;
      user.phone = '';
      user.profilePhoto = null;
      user.bio = '';
      user.isDeleted = true;
      user.deletedAt = new Date();
      await user.save({ validateBeforeSave: false });
      logger.info(`User soft-deleted by admin: ${user._id}`);
      ApiResponse.success(res, null, 'User soft-deleted (has exchange/review history)');
    }
  } catch (error) {
    next(error);
  }
};

const listRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      filter.$or = [
        { description: { $regex: req.query.search, $options: 'i' } },
        { whatIOffer: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const [requests, total] = await Promise.all([
      CareRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('posterId', 'name email')
        .populate('petId', 'name species')
        .populate('acceptedOffer')
        .lean(),
      CareRequest.countDocuments(filter)
    ]);

    ApiResponse.paginated(res, requests, {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total
    });
  } catch (error) {
    next(error);
  }
};

const removeRequest = async (req, res, next) => {
  try {
    const request = await CareRequest.findById(req.params.id);
    if (!request) return next(ApiError.notFound('Request not found'));

    request.status = 'Cancelled';
    request.adminRemoved = true;
    await request.save();

    await Offer.updateMany(
      { requestId: request._id, status: { $in: ['Pending', 'Accepted'] } },
      { status: 'Cancelled' }
    );

    await Notification.create({
      userId: request.posterId,
      type: NOTIFICATION_TYPES.REQUEST_CANCELLED,
      title: 'Request Removed by Admin',
      message: 'Your care request has been removed by the admin due to policy violation.',
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    logger.info(`Request removed by admin: ${request._id}`);
    ApiResponse.success(res, null, 'Request removed');
  } catch (error) {
    next(error);
  }
};

const listReviews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.isRemoved === 'true') filter.isRemoved = true;
    if (req.query.isRemoved === 'false') filter.isRemoved = false;

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reviewerId', 'name email')
        .populate('revieweeId', 'name email')
        .populate('exchangeId', 'description status')
        .lean(),
      Review.countDocuments(filter)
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

const removeReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return next(ApiError.notFound('Review not found'));

    review.isRemoved = true;
    review.removedReason = 'Removed by admin';
    await review.save();

    await recalculateAvgRating(review.revieweeId);
    await recalculateTrustScore(review.revieweeId);

    await Notification.create({
      userId: review.reviewerId,
      type: NOTIFICATION_TYPES.NEW_REVIEW,
      title: 'Review Removed',
      message: 'Your review has been removed by the admin.',
      relatedId: review._id,
      relatedType: 'Review'
    });

    logger.info(`Review removed by admin: ${review._id}`);
    ApiResponse.success(res, null, 'Review removed');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStats, listUsers, getUserById, suspendUser, unsuspendUser,
  verifyNeighbor, deleteUser, listRequests, removeRequest,
  listReviews, removeReview
};
