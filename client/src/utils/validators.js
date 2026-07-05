export const nameRule = {
  required: 'Name is required',
  minLength: 2,
  maxLength: 50,
  pattern: /^[a-zA-Z\s'-]+$/,
  message: 'Name can only contain letters, spaces, hyphens and apostrophes'
};

export const emailRule = {
  required: 'Email is required',
  pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  message: 'Invalid email format'
};

export const passwordRule = {
  required: 'Password is required',
  minLength: 8,
  validate: (value) => {
    if (!/[A-Z]/.test(value)) return 'Must contain at least one uppercase letter';
    if (!/[0-9]/.test(value)) return 'Must contain at least one number';
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value)) return 'Must contain at least one special character';
    return '';
  }
};

export const phoneRule = {
  pattern: /^[6-9]\d{9}$/,
  message: 'Enter a valid Indian mobile number'
};

export const requiredRule = (msg = 'This field is required') => ({
  required: msg
});

export const bioRule = {
  maxLength: 300,
  message: 'Bio cannot exceed 300 characters'
};

export const descriptionRule = {
  required: 'Description is required',
  minLength: 20,
  maxLength: 1000
};

export const whatIOfferRule = {
  required: 'What you offer is required',
  minLength: 10,
  maxLength: 300
};

export const reviewCommentRule = {
  required: 'Comment is required',
  minLength: 10,
  maxLength: 300
};

export const otpRule = {
  required: 'OTP is required',
  minLength: 6,
  maxLength: 6,
  pattern: /^[0-9]{6}$/,
  message: 'OTP must be exactly 6 digits'
};

export const petNameRule = {
  required: 'Pet name is required',
  minLength: 1,
  maxLength: 50
};

export const offerMessageRule = {
  required: 'Message is required',
  minLength: 30,
  maxLength: 500
};

export const getPasswordStrength = (password) => {
  if (!password) return { level: 0, label: '', color: 'transparent', width: '0%' };

  let score = 0;
  if (password.length >= 8) score += 20;
  if (password.length >= 12) score += 10;
  if (/[A-Z]/.test(password)) score += 20;
  if (/[a-z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 20;
  if (/[^a-zA-Z0-9]/.test(password)) score += 20;

  if (score <= 30) return { level: 1, label: 'Weak', color: '#d63b3b', width: '25%' };
  if (score <= 60) return { level: 2, label: 'Fair', color: '#e8a020', width: '55%' };
  return { level: 3, label: 'Strong', color: '#2d9e5f', width: '100%' };
};
