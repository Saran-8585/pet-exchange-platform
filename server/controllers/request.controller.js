const mongoose = require('mongoose');
const CareRequest = require('../models/CareRequest');
const Offer = require('../models/Offer');
const Pet = require('../models/Pet');
const Notification = require('../models/Notification');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');
const { MAX_OPEN_REQUESTS, NOTIFICATION_TYPES } = require('../config/constants');
const { recalculateTrustScore, checkAndAwardBadges } = require('../utils/trustScore');

const createRequest = async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.body.petId);
    if (!pet || pet.ownerId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('Pet not found or does not belong to you'));
    }
    if (!pet.isActive) {
      return next(ApiError.badRequest('This pet is not active'));
    }

    const openRequestsCount = await CareRequest.countDocuments({
      posterId: req.user.userId,
      status: 'Open'
    });
    if (openRequestsCount >= MAX_OPEN_REQUESTS) {
      return next(ApiError.badRequest(`You can have at most ${MAX_OPEN_REQUESTS} open requests at a time. Complete or cancel some first.`));
    }

    const user = await User.findById(req.user.userId).lean();
    const requestData = {
      ...req.body,
      posterId: req.user.userId,
      city: req.body.city || user.city,
      neighbourhood: req.body.neighbourhood || user.neighbourhood
    };

    const request = await CareRequest.create(requestData);

    logger.info(`Care request created: ${request._id} by user ${req.user.userId}`);
    ApiResponse.success(res, request, 'Care request created', 201);
  } catch (error) {
    next(error);
  }
};

const listRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = {};

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await CareRequest.updateMany(
      { status: 'Open', startDate: { $lt: today } },
      { status: 'Expired' }
    );

    filter.status = req.query.status || 'Open';
    if (req.query.city) filter.city = { $regex: req.query.city, $options: 'i' };
    if (req.query.neighbourhood) filter.neighbourhood = { $regex: req.query.neighbourhood, $options: 'i' };
    if (req.query.urgency) filter.urgency = req.query.urgency;
    if (req.query.careType) {
      const types = Array.isArray(req.query.careType) ? req.query.careType : [req.query.careType];
      filter.careType = { $in: types };
    }
    if (req.query.startDateFrom || req.query.startDateTo) {
      filter.startDate = {};
      if (req.query.startDateFrom) filter.startDate.$gte = new Date(req.query.startDateFrom);
      if (req.query.startDateTo) filter.startDate.$lte = new Date(req.query.startDateTo);
    }

    if (req.query.species) {
      const pets = await Pet.find({ species: req.query.species, isActive: true }).select('_id').lean();
      filter.petId = { $in: pets.map(p => p._id) };
    }

    if (req.query.search) {
      filter.$or = [
        { description: { $regex: req.query.search, $options: 'i' } },
        { whatIOffer: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    if (req.query.excludeMine && req.user) {
      filter.posterId = { $ne: req.user.userId };
    }

    const sortBy = req.query.sortBy || 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
    const sortObj = {};
    if (sortBy === 'startDate') sortObj.startDate = sortOrder;
    else if (sortBy === 'urgency') sortObj.urgency = sortOrder;
    else sortObj.createdAt = sortOrder;

    const [requests, total] = await Promise.all([
      CareRequest.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate('posterId', 'name profilePhoto trustScore badges city neighbourhood')
        .populate('petId', 'name species breed photos age size')
        .lean(),
      CareRequest.countDocuments(filter)
    ]);

    const requestIds = requests.map(r => r._id);
    const offerCounts = await Offer.aggregate([
      { $match: { requestId: { $in: requestIds }, status: { $ne: 'Withdrawn' } } },
      { $group: { _id: '$requestId', count: { $sum: 1 } } }
    ]);
    const offerCountMap = {};
    offerCounts.forEach(o => { offerCountMap[o._id.toString()] = o.count; });

    const data = requests.map(r => ({
      ...r,
      offerCount: offerCountMap[r._id.toString()] || 0
    }));

    ApiResponse.paginated(res, data, {
      page, limit, total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total
    });
  } catch (error) {
    next(error);
  }
};

const getMyRequests = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 12));
    const skip = (page - 1) * limit;

    const filter = { posterId: req.user.userId };
    if (req.query.status) filter.status = req.query.status;

    const [requests, total] = await Promise.all([
      CareRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('petId', 'name species breed photos')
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

const getRequestById = async (req, res, next) => {
  try {
    await CareRequest.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } });

    const request = await CareRequest.findById(req.params.id)
      .populate('posterId', 'name profilePhoto trustScore badges avgRating totalReviews city neighbourhood createdAt')
      .populate('petId', 'name species breed age gender size photos description specialNeeds vaccinated friendlyWith')
      .populate({
        path: 'acceptedOffer',
        populate: { path: 'offererId', select: 'name profilePhoto trustScore badges' }
      })
      .lean();

    if (!request) return next(ApiError.notFound('Request not found'));

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (request.status === 'Open' && request.startDate < today) {
      await CareRequest.findByIdAndUpdate(req.params.id, { status: 'Expired' });
      request.status = 'Expired';
    }

    const offerCount = await Offer.countDocuments({
      requestId: request._id,
      status: { $nin: ['Withdrawn', 'Cancelled'] }
    });

    ApiResponse.success(res, { ...request, offerCount });
  } catch (error) {
    next(error);
  }
};

const updateRequest = async (req, res, next) => {
  try {
    const request = await CareRequest.findById(req.params.id);
    if (!request) return next(ApiError.notFound('Request not found'));
    if (request.posterId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only edit your own request'));
    }
    if (request.status !== 'Open') {
      return next(ApiError.badRequest('Can only edit open requests'));
    }

    const allowedFields = ['description', 'careType', 'startDate', 'endDate', 'startTime', 'exchangeType', 'whatIOffer', 'urgency', 'city', 'neighbourhood'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) request[field] = req.body[field];
    });
    await request.save();

    logger.info(`Request updated: ${request._id}`);
    ApiResponse.success(res, request, 'Request updated successfully');
  } catch (error) {
    next(error);
  }
};

const cancelRequest = async (req, res, next) => {
  try {
    const request = await CareRequest.findById(req.params.id).populate('acceptedOffer');
    if (!request) return next(ApiError.notFound('Request not found'));
    if (request.posterId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only cancel your own request'));
    }
    if (!['Open', 'In Progress'].includes(request.status)) {
      return next(ApiError.badRequest('Can only cancel open or in-progress requests'));
    }

    request.status = 'Cancelled';
    await request.save();

    await Offer.updateMany(
      { requestId: request._id, status: { $in: ['Pending', 'Accepted'] } },
      { status: 'Cancelled' }
    );

    if (request.acceptedOffer) {
      await Notification.create({
        userId: request.acceptedOffer.offererId,
        type: NOTIFICATION_TYPES.REQUEST_CANCELLED,
        title: 'Request Cancelled',
        message: 'A care request you accepted has been cancelled.',
        relatedId: request._id,
        relatedType: 'CareRequest'
      });
    }

    logger.info(`Request cancelled: ${request._id}`);
    ApiResponse.success(res, null, 'Request cancelled successfully');
  } catch (error) {
    next(error);
  }
};

const completeRequest = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const request = await CareRequest.findById(req.params.id).session(session);
    if (!request) {
      await session.abortTransaction();
      return next(ApiError.notFound('Request not found'));
    }
    if (request.posterId.toString() !== req.user.userId) {
      await session.abortTransaction();
      return next(ApiError.forbidden('Only the poster can complete this request'));
    }
    if (request.status !== 'In Progress') {
      await session.abortTransaction();
      return next(ApiError.badRequest('Request must be in progress to complete'));
    }
    if (!request.acceptedOffer) {
      await session.abortTransaction();
      return next(ApiError.badRequest('No accepted offer found'));
    }

    request.status = 'Completed';
    await request.save({ session });

    const offer = await Offer.findById(request.acceptedOffer).session(session);
    if (offer) {
      offer.status = 'Accepted';
      await offer.save({ session });
    }

    const poster = await User.findById(request.posterId).session(session);
    const caretaker = await User.findById(offer.offererId).session(session);

    if (poster) {
      poster.totalExchanges = (poster.totalExchanges || 0) + 1;
      await poster.save({ session, validateBeforeSave: false });
    }
    if (caretaker) {
      caretaker.totalExchanges = (caretaker.totalExchanges || 0) + 1;
      await caretaker.save({ session, validateBeforeSave: false });
    }

    await session.commitTransaction();

    await recalculateTrustScore(request.posterId);
    await recalculateTrustScore(offer.offererId);
    await checkAndAwardBadges(request.posterId);
    await checkAndAwardBadges(offer.offererId);

    await Notification.create({
      userId: request.posterId,
      type: NOTIFICATION_TYPES.EXCHANGE_COMPLETED,
      title: 'Exchange Completed',
      message: 'Your pet care exchange has been completed. Please leave a review!',
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    await Notification.create({
      userId: offer.offererId,
      type: NOTIFICATION_TYPES.EXCHANGE_COMPLETED,
      title: 'Exchange Completed',
      message: 'The pet care exchange has been completed. Please leave a review!',
      relatedId: request._id,
      relatedType: 'CareRequest'
    });

    logger.info(`Request completed: ${request._id}`);
    ApiResponse.success(res, null, 'Exchange completed successfully!');
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

module.exports = {
  createRequest, listRequests, getMyRequests, getRequestById,
  updateRequest, cancelRequest, completeRequest
};
