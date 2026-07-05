const Pet = require('../models/Pet');
const CareRequest = require('../models/CareRequest');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const logger = require('../utils/logger');
const { MAX_ACTIVE_PETS } = require('../config/constants');

const createPet = async (req, res, next) => {
  try {
    const activePetsCount = await Pet.countDocuments({ ownerId: req.user.userId, isActive: true });
    if (activePetsCount >= MAX_ACTIVE_PETS) {
      return next(ApiError.badRequest(`You can only have up to ${MAX_ACTIVE_PETS} active pets. Deactivate one first.`));
    }

    const petData = { ...req.body, ownerId: req.user.userId };
    const pet = await Pet.create(petData);

    logger.info(`Pet created: ${pet.name} by user ${req.user.userId}`);
    ApiResponse.success(res, pet, 'Pet profile created', 201);
  } catch (error) {
    next(error);
  }
};

const getMyPets = async (req, res, next) => {
  try {
    const pets = await Pet.find({ ownerId: req.user.userId }).sort({ createdAt: -1 }).lean();
    ApiResponse.success(res, pets);
  } catch (error) {
    next(error);
  }
};

const getPetById = async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id).populate('ownerId', 'name profilePhoto city').lean();
    if (!pet || !pet.isActive) {
      return next(ApiError.notFound('Pet not found'));
    }
    ApiResponse.success(res, pet);
  } catch (error) {
    next(error);
  }
};

const updatePet = async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id);
    if (!pet) return next(ApiError.notFound('Pet not found'));
    if (pet.ownerId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only edit your own pet'));
    }

    const allowedFields = ['name', 'species', 'breed', 'age', 'gender', 'size', 'description', 'specialNeeds', 'vaccinated', 'friendlyWith'];
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) pet[field] = req.body[field];
    });
    await pet.save();

    logger.info(`Pet updated: ${pet._id}`);
    ApiResponse.success(res, pet, 'Pet updated successfully');
  } catch (error) {
    next(error);
  }
};

const deletePet = async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id);
    if (!pet) return next(ApiError.notFound('Pet not found'));
    if (pet.ownerId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only delete your own pet'));
    }

    pet.isActive = false;
    await pet.save();

    await CareRequest.updateMany(
      { petId: pet._id, status: 'Open' },
      { status: 'Cancelled' }
    );

    logger.info(`Pet soft-deleted: ${pet._id}`);
    ApiResponse.success(res, null, 'Pet removed successfully');
  } catch (error) {
    next(error);
  }
};

const uploadPetPhotos = async (req, res, next) => {
  try {
    const pet = await Pet.findById(req.params.id);
    if (!pet) return next(ApiError.notFound('Pet not found'));
    if (pet.ownerId.toString() !== req.user.userId) {
      return next(ApiError.forbidden('You can only update your own pet'));
    }

    if (!req.processedPhotos || req.processedPhotos.length === 0) {
      return next(ApiError.badRequest('No photos uploaded'));
    }

    const allPhotos = [...req.processedPhotos];
    if (allPhotos.length > 4) {
      return next(ApiError.badRequest('Maximum 4 photos allowed'));
    }

    pet.photos = allPhotos;
    await pet.save();

    logger.info(`Pet photos updated for pet ${pet._id}`);
    ApiResponse.success(res, { photos: pet.photos }, 'Photos uploaded successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = { createPet, getMyPets, getPetById, updatePet, deletePet, uploadPetPhotos };
