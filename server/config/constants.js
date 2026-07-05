const CARETYPES = [
  'Pet Sitting', 'Dog Walking', 'Grooming', 'Feeding',
  'Vet Visit Companion', 'Boarding', 'Other'
];

const SPECIES = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Fish', 'Other'];

const GENDERS = ['Male', 'Female', 'Unknown'];

const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'XLarge'];

const FRIENDLY_WITH = ['Dogs', 'Cats', 'Kids', 'Strangers', 'Other Pets'];

const URGENCY = ['Normal', 'Urgent', 'Emergency'];

const REQUEST_STATUSES = ['Open', 'In Progress', 'Completed', 'Cancelled', 'Expired'];

const OFFER_STATUSES = ['Pending', 'Accepted', 'Declined', 'Withdrawn', 'Cancelled'];

const EXCHANGE_TYPES = ['Favor', 'Skill Exchange', 'Both'];

const REVIEW_ROLES = ['Poster', 'Caretaker'];

const BADGES = {
  NEW_MEMBER: 'New Member',
  EMAIL_VERIFIED: 'Email Verified',
  TRUSTED_NEIGHBOR: 'Trusted Neighbor',
  FIRST_EXCHANGE: 'First Exchange',
  FIVE_EXCHANGES: '5 Exchanges',
  TOP_RATED: 'Top Rated',
  SUPER_HOST: 'Super Host'
};

const NOTIFICATION_TYPES = {
  NEW_OFFER: 'NEW_OFFER',
  OFFER_ACCEPTED: 'OFFER_ACCEPTED',
  OFFER_DECLINED: 'OFFER_DECLINED',
  REQUEST_CANCELLED: 'REQUEST_CANCELLED',
  EXCHANGE_COMPLETED: 'EXCHANGE_COMPLETED',
  NEW_REVIEW: 'NEW_REVIEW',
  BADGE_AWARDED: 'BADGE_AWARDED',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED'
};

const MAX_ACTIVE_PETS = 5;
const MAX_OPEN_REQUESTS = 5;
const MAX_FAILED_LOGINS = 5;
const LOCKOUT_MINUTES = 15;
const TRUST_BASE = 50;
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

module.exports = {
  CARETYPES, SPECIES, GENDERS, SIZES, FRIENDLY_WITH,
  URGENCY, REQUEST_STATUSES, OFFER_STATUSES, EXCHANGE_TYPES,
  REVIEW_ROLES, BADGES, NOTIFICATION_TYPES,
  MAX_ACTIVE_PETS, MAX_OPEN_REQUESTS, MAX_FAILED_LOGINS,
  LOCKOUT_MINUTES, TRUST_BASE, MAX_FILE_SIZE, ALLOWED_MIME_TYPES
};
