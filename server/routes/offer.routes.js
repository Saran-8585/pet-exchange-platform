const express = require('express');
const router = express.Router();
const offerController = require('../controllers/offer.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createOffer } = require('../validations/request.validation');

router.post('/', verifyToken, createOffer, validate, offerController.createOffer);
router.get('/request/:requestId', verifyToken, offerController.getOffersByRequest);
router.get('/my', verifyToken, offerController.getMyOffers);
router.patch('/:id/accept', verifyToken, offerController.acceptOffer);
router.patch('/:id/decline', verifyToken, offerController.declineOffer);
router.patch('/:id/withdraw', verifyToken, offerController.withdrawOffer);

module.exports = router;
