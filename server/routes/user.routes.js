const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { updateProfile } = require('../validations/user.validation');
const { uploadSingle, processProfilePhoto } = require('../middleware/upload.middleware');

router.get('/me', verifyToken, userController.getMyProfile);
router.put('/me', verifyToken, updateProfile, validate, userController.updateProfile);
router.patch('/me/photo', verifyToken, uploadSingle, processProfilePhoto, userController.uploadProfilePhoto);
router.delete('/me', verifyToken, userController.deleteAccount);
router.get('/:id', userController.getPublicProfile);
router.get('/:id/reviews', userController.getUserReviews);
router.get('/:id/pets', userController.getUserPets);

module.exports = router;
