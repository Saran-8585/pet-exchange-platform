const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/role.middleware');
const { heavyLimiter } = require('../middleware/rateLimiter.middleware');

router.use(verifyToken, requireRole('admin'), heavyLimiter);

router.get('/stats', adminController.getStats);
router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUserById);
router.patch('/users/:id/suspend', adminController.suspendUser);
router.patch('/users/:id/unsuspend', adminController.unsuspendUser);
router.patch('/users/:id/verify-neighbor', adminController.verifyNeighbor);
router.delete('/users/:id', adminController.deleteUser);
router.get('/requests', adminController.listRequests);
router.patch('/requests/:id/remove', adminController.removeRequest);
router.get('/reviews', adminController.listReviews);
router.patch('/reviews/:id/remove', adminController.removeReview);

module.exports = router;
