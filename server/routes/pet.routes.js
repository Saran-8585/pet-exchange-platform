const express = require('express');
const router = express.Router();
const petController = require('../controllers/pet.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createPet, updatePet } = require('../validations/pet.validation');
const { uploadMulti, processPetPhotos } = require('../middleware/upload.middleware');

router.post('/', verifyToken, createPet, validate, petController.createPet);
router.get('/my', verifyToken, petController.getMyPets);
router.get('/:id', petController.getPetById);
router.put('/:id', verifyToken, updatePet, validate, petController.updatePet);
router.delete('/:id', verifyToken, petController.deletePet);
router.post('/:id/photos', verifyToken, uploadMulti, processPetPhotos, petController.uploadPetPhotos);

module.exports = router;
