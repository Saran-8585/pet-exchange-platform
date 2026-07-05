const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { validate } = require('../middleware/validate.middleware');
const { register, login, forgotPassword, resetPassword, changePassword, resendVerification } = require('../validations/auth.validation');
const { authLimiter } = require('../middleware/rateLimiter.middleware');

router.post('/register', authLimiter, register, validate, authController.register);
router.post('/login', authLimiter, login, validate, authController.login);
router.post('/logout', verifyToken, authController.logout);
router.post('/refresh-token', authLimiter, authController.refreshToken);
router.get('/verify-email', authController.verifyEmail);
router.post('/resend-verification', authLimiter, resendVerification, validate, authController.resendVerification);
router.post('/forgot-password', authLimiter, forgotPassword, validate, authController.forgotPassword);
router.post('/reset-password', authLimiter, resetPassword, validate, authController.resetPassword);
router.post('/change-password', verifyToken, changePassword, validate, authController.changePassword);

module.exports = router;
