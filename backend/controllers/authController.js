const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const generateToken = require('../utils/generateToken');
const {
  isNonEmptyString,
  isValidEmail,
  isValidPhone,
} = require('../utils/validators');

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, locality } = req.body;

  if (!isNonEmptyString(name)) {
    throw new ApiError(400, 'Name is required');
  }

  if (!isValidEmail(email)) {
    throw new ApiError(400, 'A valid email address is required');
  }

  if (typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long');
  }

  if (!isValidPhone(phone)) {
    throw new ApiError(400, 'A valid phone number is required');
  }

  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    phone: phone.trim(),
    locality: isNonEmptyString(locality) ? locality.trim() : '',
    role: 'resident',
  });

  const token = generateToken(user._id);

  return sendResponse(res, 201, 'Registration successful', { token, user });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isValidEmail(email) || typeof password !== 'string' || !password) {
    throw new ApiError(400, 'A valid email and password are required');
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
  }).select('+password');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const isPasswordCorrect = await user.comparePassword(password);
  if (!isPasswordCorrect) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id);

  user.password = undefined;

  return sendResponse(res, 200, 'Login successful', { token, user });
});

const getCurrentUser = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Current user profile retrieved', { user: req.user })
);

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, locality } = req.body;
  const updates = {};

  if (name !== undefined) {
    if (!isNonEmptyString(name)) throw new ApiError(400, 'Name cannot be empty');
    updates.name = name.trim();
  }
  if (phone !== undefined) {
    if (!isValidPhone(phone)) throw new ApiError(400, 'A valid phone number is required');
    updates.phone = phone.trim();
  }
  if (locality !== undefined) {
    updates.locality = isNonEmptyString(locality) ? locality.trim() : '';
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  return sendResponse(res, 200, 'Profile updated successfully', { user });
});

const logoutUser = asyncHandler(async (req, res) =>
  sendResponse(res, 200, 'Logged out successfully')
);

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile,
  logoutUser,
};
