const mongoose = require('mongoose');
const Offer = require('../models/Offer');
const CareRequest = require('../models/CareRequest');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Pet = require('../models/Pet');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');
const { NOTIFICATION_TYPES } = require('../config/constants');

const createOffer = async (req, res, next) => {
  try {
    const { requestId, message } = req.body;

    const request = await CareRequest.findById(requestId);
    if (!request) return next(ApiError.notFound('Request not found'));
    if (request.posterId.toString() === req.user.userId) {
      return next(ApiError.badRequest('You cannot offer on your own request'));
    }
    if (request.status !== 'Open') {
      return next(ApiError.badRequest('This request is no longer open'));
    }

    const existingOffer = await Offer.findOne({ requestId, offererId: req.user.userId, status: { $ne: 'Withdrawn' } });
    if (existingOffer) {
      return next(ApiError.conflict('You already submitted an offer for this request'));
    }

    const activePetsCount = await Pet.countDocuments({ ownerId: req.user.userId, isActive: true });
    const user = await User.findById(req.user.userId);
    if (activePetsCount === 0 && (user.totalExchanges || 0) === 0) {
      return next(ApiError.forbidden('You need at least one active pet or one completed exchange to offer care'));
    }

    const offer = await Offer.create({
      requestId, offererId: req.user.userId, message
    });

    await Notification.create({
      userId: request.posterId,
      type: NOTIFICATION_TYPES.NEW_OFFER,
      title: 'New Care Offer',
      message: `Someone offered to help with your request for ${request.description.substring(0, 50)}...`,
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    logger.info(`Offer created: ${offer._id} on request ${requestId}`);
    ApiResponse.success(res, offer, 'Offer submitted successfully', 201);
  } catch (error) {
    next(error);
  }
};

const getOffersByRequest = async (req, res, next) => {
  try {
    const request = await CareRequest.findById(req.params.requestId);
    if (!request) return next(ApiError.notFound('Request not found'));
    if (request.posterId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('Only the request poster can view offers'));
    }

    const offers = await Offer.find({ requestId: req.params.requestId })
      .sort({ createdAt: -1 })
      .populate('offererId', 'name profilePhoto trustScore badges avgRating totalExchanges createdAt')
      .lean();

    const sorted = offers.sort((a, b) => (b.offererId?.trustScore || 0) - (a.offererId?.trustScore || 0));

    ApiResponse.success(res, sorted);
  } catch (error) {
    next(error);
  }
};

const getMyOffers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = { offererId: req.user.userId };
    if (req.query.status) filter.status = req.query.status;

    const [offers, total] = await Promise.all([
      Offer.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: 'requestId',
          select: 'description startDate endDate status careType urgency city',
          populate: { path: 'petId', select: 'name species photos' }
        })
        .lean(),
      Offer.countDocuments(filter)
    ]);

    ApiResponse.paginated(res, offers, {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total
    });
  } catch (error) {
    next(error);
  }
};

const acceptOffer = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const offer = await Offer.findById(req.params.id).session(session);
    if (!offer) {
      await session.abortTransaction();
      return next(ApiError.notFound('Offer not found'));
    }

    const request = await CareRequest.findById(offer.requestId).session(session);
    if (!request) {
      await session.abortTransaction();
      return next(ApiError.notFound('Request not found'));
    }
    if (request.posterId.toString() !== req.user.userId) {
      await session.abortTransaction();
      return next(ApiError.forbidden('Only the request poster can accept offers'));
    }
    if (request.status !== 'Open') {
      await session.abortTransaction();
      return next(ApiError.badRequest('Request is no longer open'));
    }
    if (offer.status !== 'Pending') {
      await session.abortTransaction();
      return next(ApiError.badRequest('Offer is no longer pending'));
    }

    offer.status = 'Accepted';
    await offer.save({ session });

    await Offer.updateMany(
      { requestId: request._id, _id: { $ne: offer._id }, status: 'Pending' },
      { status: 'Declined' }
    ).session(session);

    request.status = 'In Progress';
    request.acceptedOffer = offer._id;
    await request.save({ session });

    await session.commitTransaction();

    await Notification.create({
      userId: offer.offererId,
      type: NOTIFICATION_TYPES.OFFER_ACCEPTED,
      title: 'Offer Accepted!',
      message: `Your offer for "${request.description.substring(0, 50)}..." has been accepted!`,
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    const declinedOffers = await Offer.find({
      requestId: request._id,
      status: 'Declined',
      offererId: { $ne: offer.offererId }
    }).lean();

    for (const declined of declinedOffers) {
      await Notification.create({
        userId: declined.offererId,
        type: NOTIFICATION_TYPES.OFFER_DECLINED,
        title: 'Offer Declined',
        message: `Your offer for a care request has been declined as another offer was accepted.`,
        relatedId: request._id,
        relatedType: 'CareRequest'
      });
    }

    logger.info(`Offer accepted: ${offer._id} on request ${request._id}`);
    ApiResponse.success(res, null, 'Offer accepted! The exchange is now in progress.');
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const declineOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return next(ApiError.notFound('Offer not found'));

    const request = await CareRequest.findById(offer.requestId);
    if (!request) return next(ApiError.notFound('Request not found'));
    if (request.posterId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('Only the request poster can decline offers'));
    }
    if (offer.status !== 'Pending') {
      return next(ApiError.badRequest('Offer is no longer pending'));
    }

    offer.status = 'Declined';
    await offer.save();

    await Notification.create({
      userId: offer.offererId,
      type: NOTIFICATION_TYPES.OFFER_DECLINED,
      title: 'Offer Declined',
      message: 'The request poster has declined your offer.',
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    logger.info(`Offer declined: ${offer._id}`);
    ApiResponse.success(res, null, 'Offer declined');
  } catch (error) {
    next(error);
  }
};

const withdrawOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return next(ApiError.notFound('Offer not found'));
    if (offer.offererId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only withdraw your own offer'));
    }
    if (offer.status !== 'Pending') {
      return next(ApiError.badRequest('Can only withdraw pending offers'));
    }

    offer.status = 'Withdrawn';
    await offer.save();

    logger.info(`Offer withdrawn: ${offer._id}`);
    ApiResponse.success(res, null, 'Offer withdrawn successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createOffer, getOffersByRequest, getMyOffers, acceptOffer, declineOffer, withdrawOffer };
