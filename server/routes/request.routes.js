const express = require('express');
const router = express.Router();
const requestController = require('../controllers/request.controller');
const { verifyToken, optionalAuth } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { createRequest, updateRequest } = require('../validations/request.validation');

router.post('/', verifyToken, createRequest, validate, requestController.createRequest);
router.get('/', optionalAuth, requestController.listRequests);
router.get('/my', verifyToken, requestController.getMyRequests);
router.get('/:id', requestController.getRequestById);
router.put('/:id', verifyToken, updateRequest, validate, requestController.updateRequest);
router.patch('/:id/cancel', verifyToken, requestController.cancelRequest);
router.patch('/:id/complete', verifyToken, requestController.completeRequest);

module.exports = router;
