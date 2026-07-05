export const CARE_TYPES = [
  'Pet Sitting', 'Dog Walking', 'Grooming', 'Feeding',
  'Vet Visit Companion', 'Boarding', 'Other'
];

export const SPECIES = ['Dog', 'Cat', 'Bird', 'Rabbit', 'Fish', 'Other'];

export const SIZES = ['Tiny', 'Small', 'Medium', 'Large', 'XLarge'];
export const GENDERS = ['Male', 'Female', 'Unknown'];
export const FRIENDLY_WITH = ['Dogs', 'Cats', 'Kids', 'Strangers', 'Other Pets'];

export const URGENCY = ['Normal', 'Urgent', 'Emergency'];

export const REQUEST_STATUSES = {
  Open: 'Open',
  'In Progress': 'In Progress',
  Completed: 'Completed',
  Cancelled: 'Cancelled',
  Expired: 'Expired'
};

export const OFFER_STATUSES = {
  Pending: 'Pending',
  Accepted: 'Accepted',
  Declined: 'Declined',
  Withdrawn: 'Withdrawn',
  Cancelled: 'Cancelled'
};

export const EXCHANGE_TYPES = ['Favor', 'Skill Exchange', 'Both'];

export const NOTIFICATION_TYPES_MAP = {
  NEW_OFFER: 'New Offer',
  OFFER_ACCEPTED: 'Offer Accepted',
  OFFER_DECLINED: 'Offer Declined',
  REQUEST_CANCELLED: 'Request Cancelled',
  EXCHANGE_COMPLETED: 'Exchange Completed',
  NEW_REVIEW: 'New Review',
  BADGE_AWARDED: 'Badge Earned',
  ACCOUNT_LOCKED: 'Account Locked',
  ACCOUNT_SUSPENDED: 'Account Suspended'
};

export const TRUST_COLORS = {
  high: 'var(--color-trust-high)',
  medium: 'var(--color-trust-medium)',
  low: 'var(--color-trust-low)'
};

export const STATUS_COLORS = {
  Open: '#4a90a4',
  'In Progress': '#e8a020',
  Completed: '#2d9e5f',
  Cancelled: '#d63b3b',
  Expired: '#8a8a8a',
  Pending: '#e8a020',
  Accepted: '#2d9e5f',
  Declined: '#d63b3b',
  Withdrawn: '#8a8a8a'
};

export const SPECIES_ICONS = {
  Dog: '🐕', Cat: '🐱', Bird: '🐦', Rabbit: '🐰', Fish: '🐠', Other: '🐾'
};
