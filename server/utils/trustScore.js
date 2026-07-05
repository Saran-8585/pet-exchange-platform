const User = require('../models/User');
const Review = require('../models/Review');
const { TRUST_BASE } = require('../config/constants');

const recalculateTrustScore = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return;

  const completedExchanges = user.totalExchanges || 0;
  const receivedReviews = await Review.find({
    revieweeId: userId,
    isRemoved: false
  });

  const fiveStarCount = receivedReviews.filter(r => r.rating === 5).length;
  const disputedExchanges = 0;
  const cancelledExchanges = 0;

  let score = TRUST_BASE;

  score += Math.min(completedExchanges * 5, 30);
  score += Math.min(fiveStarCount * 3, 20);
  score -= cancelledExchanges * 5;
  score -= disputedExchanges * 10;

  if (user.isNeighborVerified) score += 10;

  score = Math.max(0, Math.min(100, score));

  await User.findByIdAndUpdate(userId, { trustScore: score });
  return score;
};

const checkAndAwardBadges = async (userId) => {
  const user = await User.findById(userId);
  if (!user) return;

  const newBadges = [...user.badges];
  let badgeAwarded = false;

  if (!newBadges.includes('New Member')) {
    newBadges.push('New Member');
    badgeAwarded = true;
  }

  if (user.isEmailVerified && !newBadges.includes('Email Verified')) {
    newBadges.push('Email Verified');
    badgeAwarded = true;
  }

  if (user.isNeighborVerified && !newBadges.includes('Trusted Neighbor')) {
    newBadges.push('Trusted Neighbor');
    badgeAwarded = true;
  }

  if (user.totalExchanges >= 1 && !newBadges.includes('First Exchange')) {
    newBadges.push('First Exchange');
    badgeAwarded = true;
  }

  if (user.totalExchanges >= 5 && !newBadges.includes('5 Exchanges')) {
    newBadges.push('5 Exchanges');
    badgeAwarded = true;
  }

  if (user.avgRating >= 4.8 && user.totalReviews >= 5 && !newBadges.includes('Top Rated')) {
    newBadges.push('Top Rated');
    badgeAwarded = true;
  }

  if (user.totalExchanges >= 20 && !newBadges.includes('Super Host')) {
    newBadges.push('Super Host');
    badgeAwarded = true;
  }

  if (badgeAwarded) {
    await User.findByIdAndUpdate(userId, { badges: newBadges });
  }

  const lastBadge = newBadges[newBadges.length - 1];
  if (badgeAwarded && lastBadge !== user.badges[user.badges.length - 1]) {
    const Notification = require('../models/Notification');
    const { NOTIFICATION_TYPES } = require('../config/constants');
    await Notification.create({
      userId,
      type: NOTIFICATION_TYPES.BADGE_AWARDED,
      title: 'New Badge Earned!',
      message: `Congratulations! You've earned the "${lastBadge}" badge.`,
      relatedId: userId,
      relatedType: 'Review'
    });
  }

  return { badges: newBadges, awardedBadge: badgeAwarded ? lastBadge : null };
};

const recalculateAvgRating = async (userId) => {
  const result = await Review.aggregate([
    { $match: { revieweeId: userId, isRemoved: false } },
    { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);

  const avgRating = result.length > 0 ? Math.round(result[0].avgRating * 10) / 10 : 0;
  const totalReviews = result.length > 0 ? result[0].count : 0;

  await User.findByIdAndUpdate(userId, { avgRating, totalReviews });
  return { avgRating, totalReviews };
};

module.exports = { recalculateTrustScore, checkAndAwardBadges, recalculateAvgRating };
