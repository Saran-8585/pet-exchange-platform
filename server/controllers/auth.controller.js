const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const { generateTokenPair, generateEmailToken, generateAccessToken } = require('../utils/generateTokens');
const sendEmail = require('../utils/sendEmail');
const logger = require('../utils/logger');
const { MAX_FAILED_LOGINS, LOCKOUT_MINUTES, NOTIFICATION_TYPES } = require('../config/constants');

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, city, neighbourhood } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      if (existingUser.isDeleted) {
        return next(ApiError.conflict('An account with this email was deleted. Please use a different email.'));
      }
      return next(ApiError.conflict('Email already registered'));
    }

    const user = await User.create({
      name, email, password, phone, city, neighbourhood,
      badges: ['New Member']
    });

    const emailToken = generateEmailToken(user._id);
    user.emailVerificationToken = emailToken;
    user.emailVerificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${emailToken}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'Verify your PetExchange account',
        html: `<h1>Welcome to PetExchange!</h1><p>Click the link to verify your email:</p><a href="${verificationUrl}">${verificationUrl}</a><p>This link expires in 24 hours.</p>`
      });
      logger.info(`Verification email sent to ${user.email}`);
    } catch (emailError) {
      logger.error(`Failed to send verification email to ${user.email}: ${emailError.message}`);
    }

    logger.info(`New user registered: ${user.email}`);
    ApiResponse.success(res, {
      _id: user._id,
      name: user.name,
      email: user.email,
      message: 'Registration successful. Please check your email to verify your account.'
    }, 'Registration successful. Please verify your email.', 201);
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, isDeleted: false }).select('+password');
    if (!user) {
      return next(ApiError.unauthorized('Invalid email or password'));
    }

    if (user.isSuspended) {
      logger.warn(`Suspended user attempted login: ${email}`);
      return next(ApiError.forbidden('Your account has been suspended. Reason: ' + (user.suspendedReason || 'No reason provided')));
    }

    if (!user.isEmailVerified) {
      return next(ApiError.forbidden('Please verify your email first. You can resend the verification email from the login page.'));
    }

    if (user.lockUntil && user.lockUntil > Date.now()) {
      const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return next(ApiError.forbidden(`Account locked due to too many failed attempts. Try again in ${minutesLeft} minutes.`));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.failedLoginAttempts += 1;

      if (user.failedLoginAttempts >= MAX_FAILED_LOGINS) {
        user.lockUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
        logger.warn(`Account locked for ${email} due to ${MAX_FAILED_LOGINS} failed login attempts`);

        try {
          await sendEmail({
            to: user.email,
            subject: 'Account Locked - PetExchange',
            html: `<p>Your PetExchange account has been locked for ${LOCKOUT_MINUTES} minutes due to multiple failed login attempts.</p>`
          });
        } catch (e) { /* ignore email error */ }
      }

      await user.save({ validateBeforeSave: false });
      return next(ApiError.unauthorized('Invalid email or password'));
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const { accessToken, refreshToken } = await generateTokenPair(user._id, user.role);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth'
    });

    logger.info(`User logged in: ${email}`);
    ApiResponse.success(res, {
      accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto,
        isNeighborVerified: user.isNeighborVerified,
        trustScore: user.trustScore,
        badges: user.badges
      }
    }, 'Login successful');
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const refreshTokenCookie = req.cookies.refreshToken;
    if (refreshTokenCookie) {
      const tokenHash = crypto.createHash('sha256').update(refreshTokenCookie).digest('hex');
      await RefreshToken.findOneAndUpdate({ tokenHash }, { isRevoked: true });
    }

    res.clearCookie('refreshToken', { path: '/api/auth' });
    logger.info(`User logged out: ${req.user.userId}`);
    ApiResponse.success(res, null, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: rawToken } = req.cookies;
    if (!rawToken) {
      return next(ApiError.unauthorized('Refresh token required'));
    }

    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const storedToken = await RefreshToken.findOne({ tokenHash, isRevoked: false });

    if (!storedToken) {
      return next(ApiError.unauthorized('Invalid refresh token'));
    }

    if (storedToken.expiresAt < new Date()) {
      await RefreshToken.findByIdAndUpdate(storedToken._id, { isRevoked: true });
      return next(ApiError.unauthorized('Refresh token expired'));
    }

    const user = await User.findById(storedToken.userId);
    if (!user || user.isDeleted || user.isSuspended) {
      await RefreshToken.findByIdAndUpdate(storedToken._id, { isRevoked: true });
      return next(ApiError.unauthorized('User account not active'));
    }

    await RefreshToken.findByIdAndUpdate(storedToken._id, { isRevoked: true });

    const { accessToken, refreshToken: newRefreshToken } = await generateTokenPair(user._id, user.role);

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/api/auth'
    });

    logger.info(`Token refreshed for user ${user._id}`);
    ApiResponse.success(res, {
      accessToken,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePhoto: user.profilePhoto,
        trustScore: user.trustScore,
        badges: user.badges
      }
    }, 'Token refreshed successfully');
  } catch (error) {
    next(error);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;
    if (!token) {
      return next(ApiError.badRequest('Verification token is required'));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_EMAIL_SECRET);
    } catch (error) {
      return next(ApiError.badRequest('Invalid or expired verification token'));
    }

    const user = await User.findById(decoded.userId).select('+emailVerificationToken +emailVerificationExpiry');
    if (!user) {
      return next(ApiError.badRequest('User not found'));
    }

    if (user.isEmailVerified) {
      return ApiResponse.success(res, null, 'Email already verified');
    }

    if (!user.emailVerificationToken || user.emailVerificationToken !== token) {
      return next(ApiError.badRequest('Invalid verification token'));
    }

    if (user.emailVerificationExpiry < new Date()) {
      return next(ApiError.badRequest('Verification token expired. Request a new one.'));
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpiry = undefined;

    if (!user.badges.includes('Email Verified')) {
      user.badges.push('Email Verified');
    }

    await user.save({ validateBeforeSave: false });

    logger.info(`Email verified for user ${user.email}`);
    ApiResponse.success(res, null, 'Email verified successfully');
  } catch (error) {
    next(error);
  }
};

const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email, isDeleted: false }).select('+resendVerificationCount +resendVerificationLastAt');

    if (!user) {
      return ApiResponse.success(res, null, 'If an account with that email exists, a verification email has been sent.');
    }

    if (user.isEmailVerified) {
      return ApiResponse.success(res, null, 'Email already verified. You can login.');
    }

    if (user.resendVerificationLastAt) {
      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      if (user.resendVerificationLastAt > oneHourAgo && user.resendVerificationCount >= 3) {
        return next(ApiError.tooMany('Maximum 3 verification emails per hour. Try again later.'));
      }
      if (user.resendVerificationLastAt < oneHourAgo) {
        user.resendVerificationCount = 0;
      }
    }

    const emailToken = generateEmailToken(user._id);
    user.emailVerificationToken = emailToken;
    user.emailVerificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    user.resendVerificationCount = (user.resendVerificationCount || 0) + 1;
    user.resendVerificationLastAt = new Date();
    await user.save({ validateBeforeSave: false });

    const verificationUrl = `${process.env.CLIENT_URL}/verify-email?token=${emailToken}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'Verify your PetExchange account',
        html: `<h1>PetExchange Email Verification</h1><p>Click the link to verify your email:</p><a href="${verificationUrl}">${verificationUrl}</a>`
      });
    } catch (err) {
      logger.error(`Failed to resend verification email: ${err.message}`);
    }

    logger.info(`Verification email resent to ${email}`);
    ApiResponse.success(res, null, 'Verification email sent. Please check your inbox.');
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email, isDeleted: false }).select('+passwordResetOTP +passwordResetExpiry');

    if (!user) {
      return ApiResponse.success(res, null, 'If an account with that email exists, an OTP has been sent.');
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedOTP = await require('bcryptjs').hash(otp, 12);

    user.passwordResetOTP = hashedOTP;
    user.passwordResetExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    try {
      await sendEmail({
        to: user.email,
        subject: 'Password Reset OTP - PetExchange',
        html: `<h1>Password Reset</h1><p>Your OTP for password reset is:</p><h2>${otp}</h2><p>This OTP expires in 10 minutes.</p>`
      });
    } catch (err) {
      logger.error(`Failed to send OTP email: ${err.message}`);
    }

    logger.info(`Password reset OTP sent to ${email}`);
    ApiResponse.success(res, null, 'OTP sent to your email if it exists in our system.');
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { email, otp, password } = req.body;
    const user = await User.findOne({ email, isDeleted: false }).select('+passwordResetOTP +passwordResetExpiry');

    if (!user) {
      return next(ApiError.badRequest('Invalid request'));
    }

    if (!user.passwordResetOTP || !user.passwordResetExpiry) {
      return next(ApiError.badRequest('No password reset requested'));
    }

    if (user.passwordResetExpiry < new Date()) {
      user.passwordResetOTP = undefined;
      user.passwordResetExpiry = undefined;
      await user.save({ validateBeforeSave: false });
      return next(ApiError.badRequest('OTP expired. Request a new one.'));
    }

    const isValidOTP = await require('bcryptjs').compare(otp, user.passwordResetOTP);
    if (!isValidOTP) {
      return next(ApiError.badRequest('Invalid OTP'));
    }

    user.password = password;
    user.passwordResetOTP = undefined;
    user.passwordResetExpiry = undefined;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.passwordChangedAt = new Date();
    await user.save();

    await RefreshToken.updateMany(
      { userId: user._id, isRevoked: false },
      { isRevoked: true }
    );

    logger.info(`Password reset completed for ${email}`);
    ApiResponse.success(res, null, 'Password reset successful. Please login with your new password.');
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.userId).select('+password');

    if (!user) {
      return next(ApiError.notFound('User not found'));
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return next(ApiError.badRequest('Current password is incorrect'));
    }

    user.password = newPassword;
    user.passwordChangedAt = new Date();
    await user.save();

    await RefreshToken.updateMany(
      { userId: user._id, isRevoked: false },
      { isRevoked: true }
    );

    logger.info(`Password changed for user ${user._id}`);
    ApiResponse.success(res, null, 'Password changed successfully. Please login again.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register, login, logout, refreshToken, verifyEmail,
  resendVerification, forgotPassword, resetPassword, changePassword
};
