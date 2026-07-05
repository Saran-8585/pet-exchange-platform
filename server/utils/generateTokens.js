const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/RefreshToken');
const logger = require('./logger');

const generateAccessToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

const generateRefreshToken = async (userId) => {
  const rawToken = crypto.randomBytes(40).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);

  await RefreshToken.create({
    tokenHash,
    userId,
    expiresAt
  });

  logger.info(`Refresh token created for user ${userId}`);
  return rawToken;
};

const generateEmailToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_EMAIL_SECRET,
    { expiresIn: process.env.JWT_EMAIL_EXPIRY || '24h' }
  );
};

const generateTokenPair = async (userId, role) => {
  const accessToken = generateAccessToken(userId, role);
  const refreshToken = await generateRefreshToken(userId);
  return { accessToken, refreshToken };
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateEmailToken,
  generateTokenPair
};
