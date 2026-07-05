const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const RefreshToken = require('../models/RefreshToken');
const User = require('../models/User');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(ApiError.unauthorized('Access token required'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Access token expired'));
    }
    return next(ApiError.unauthorized('Invalid access token'));
  }
};

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
  } catch (error) {
    req.user = null;
  }
  next();
};

const verifyRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.cookies;
    if (!refreshToken) {
      return next(ApiError.unauthorized('Refresh token required'));
    }

    const tokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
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

    req.refreshTokenDoc = storedToken;
    req.user = { userId: user._id.toString(), role: user.role };
    next();
  } catch (error) {
    return next(ApiError.unauthorized('Invalid refresh token'));
  }
};

module.exports = { verifyToken, optionalAuth, verifyRefreshToken };
