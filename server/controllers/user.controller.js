const User = require('../models/User');
const Pet = require('../models/Pet');
const CareRequest = require('../models/CareRequest');
const Offer = require('../models/Offer');
const Review = require('../models/Review');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const RefreshToken = require('../models/RefreshToken');
const logger = require('../utils/logger');

const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId).lean();
    if (!user || user.isDeleted) {
      return next(ApiError.notFound('User not found'));
    }
    ApiResponse.success(res, user);
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, bio, city, neighbourhood } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (bio !== undefined) updateData.bio = bio;
    if (city !== undefined) updateData.city = city;
    if (neighbourhood !== undefined) updateData.neighbourhood = neighbourhood;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!user || user.isDeleted) {
      return next(ApiError.notFound('User not found'));
    }

    logger.info(`Profile updated for user ${user._id}`);
    ApiResponse.success(res, user, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

const uploadProfilePhoto = async (req, res, next) => {
  try {
    if (!req.processedPhoto) {
      return next(ApiError.badRequest('No photo uploaded'));
    }

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { profilePhoto: req.processedPhoto },
      { new: true }
    );

    logger.info(`Profile photo uploaded for user ${user._id}`);
    ApiResponse.success(res, { profilePhoto: req.processedPhoto }, 'Photo uploaded successfully');
  } catch (error) {
    next(error);
  }
};

const getPublicProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('name profilePhoto city neighbourhood bio trustScore badges avgRating totalReviews totalExchanges isNeighborVerified createdAt')
      .lean();

    if (!user || user.isDeleted) {
      return next(ApiError.notFound('User not found'));
    }

    ApiResponse.success(res, { ...user, memberSince: user.createdAt });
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
      Review.find({ revieweeId: req.params.id, isRemoved: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reviewerId', 'name profilePhoto')
        .lean(),
      Review.countDocuments({ revieweeId: req.params.id, isRemoved: false })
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

const getUserPets = async (req, res, next) => {
  try {
    const pets = await Pet.find({ ownerId: req.params.id, isActive: true }).lean();
    ApiResponse.success(res, pets);
  } catch (error) {
    next(error);
  }
};

const deleteAccount = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return next(ApiError.notFound('User not found'));
    }

    await CareRequest.updateMany(
      { posterId: user._id, status: { $in: ['Open', 'In Progress'] } },
      { status: 'Cancelled' }
    );

    await Offer.updateMany(
      { offererId: user._id, status: { $in: ['Pending', 'Accepted'] } },
      { status: 'Withdrawn' }
    );

    await RefreshToken.updateMany(
      { userId: user._id, isRevoked: false },
      { isRevoked: true }
    );

    user.name = 'Deleted User';
    user.email = `deleted_${user._id}@deleted.com`;
    user.phone = '';
    user.profilePhoto = null;
    user.bio = '';
    user.isDeleted = true;
    user.deletedAt = new Date();
    user.isSuspended = false;
    await user.save({ validateBeforeSave: false });

    logger.info(`Account soft-deleted: ${user._id}`);
    ApiResponse.success(res, null, 'Account deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile, updateProfile, uploadProfilePhoto,
  getPublicProfile, getUserReviews, getUserPets, deleteAccount
};
