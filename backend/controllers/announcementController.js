const Announcement = require('../models/Announcement');
const { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PRIORITIES } = require('../models/Announcement');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const { isNonEmptyString, parsePagination } = require('../utils/validators');
const { createAnnouncementNotifications } = require('../services/notificationService');

const normalize = (v) => String(v || '').trim();

const getAnnouncementAreas = asyncHandler(async (req, res) => {
  const areas = await User.distinct('locality', {
    role: 'resident',
    locality: { $exists: true, $nin: ['', null] },
  });
  const cleaned = areas.map((a) => normalize(a)).filter(Boolean).sort((a, b) => a.localeCompare(b));
  return sendResponse(res, 200, 'Announcement areas retrieved', { areas: cleaned });
});

const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, message, category, priority, recipientType, area } = req.body;

  if (!isNonEmptyString(title)) throw new ApiError(400, 'Announcement title is required');
  if (!isNonEmptyString(message)) throw new ApiError(400, 'Announcement message is required');
  if (!ANNOUNCEMENT_CATEGORIES.includes(category)) {
    throw new ApiError(400, `Category must be one of: ${ANNOUNCEMENT_CATEGORIES.join(', ')}`);
  }
  const finalPriority = priority || 'Medium';
  if (!ANNOUNCEMENT_PRIORITIES.includes(finalPriority)) {
    throw new ApiError(400, `Priority must be one of: ${ANNOUNCEMENT_PRIORITIES.join(', ')}`);
  }
  if (!['all', 'area'].includes(recipientType)) {
    throw new ApiError(400, 'Recipient type must be "all" or "area"');
  }

  const areaValue = normalize(area);
  if (recipientType === 'area' && !areaValue) {
    throw new ApiError(400, 'Please select an area for area-based announcements');
  }

  const recipientFilter = { role: 'resident' };
  if (recipientType === 'area') {
    recipientFilter.locality = { $regex: new RegExp(`^${areaValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') };
  }

  const recipients = await User.find(recipientFilter).select('_id').lean();
  if (recipientType === 'area' && recipients.length === 0) {
    throw new ApiError(400, 'No registered residents found in the selected area. Ask residents to set their locality in profile.');
  }

  const announcement = await Announcement.create({
    title: title.trim(),
    message: message.trim(),
    category,
    priority: finalPriority,
    recipientType,
    area: recipientType === 'area' ? areaValue : '',
    recipientCount: recipients.length,
    sender: req.user._id,
  });

  const notifiedCount = await createAnnouncementNotifications({
    recipients: recipients.map((r) => r._id),
    announcement,
  });

  return sendResponse(res, 201, 'Announcement sent successfully', {
    announcement,
    notifiedCount,
  });
});

const getAnnouncements = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [announcements, total] = await Promise.all([
    Announcement.find()
      .populate('sender', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Announcement.countDocuments(),
  ]);

  return sendResponse(res, 200, 'Announcements retrieved', {
    announcements,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) || 1 },
  });
});

module.exports = { createAnnouncement, getAnnouncements, getAnnouncementAreas };
