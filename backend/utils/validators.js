const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s-]{7,15}$/;

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

const isValidEmail = (value) =>
  typeof value === 'string' && EMAIL_REGEX.test(value.trim());

const isValidPhone = (value) =>
  typeof value === 'string' && PHONE_REGEX.test(value.trim());

const parsePagination = (query) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

module.exports = {
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
  parsePagination,
};
