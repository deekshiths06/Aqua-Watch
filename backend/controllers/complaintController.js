const Complaint = require('../models/Complaint');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const {
  isNonEmptyString,
  parsePagination,
} = require('../utils/validators');
const { analyzeComplaint } = require('../services/duplicateDetector');
const { createNotification } = require('../services/notificationService');

const {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} = require('../models/Complaint');

const parseCoordinates = (latitude, longitude) => {
  const lat = Number(latitude);
  const lng = Number(longitude);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    throw new ApiError(
      400,
      'Valid latitude (-90 to 90) and longitude (-180 to 180) are required'
    );
  }

  return { lat, lng };
};

const createComplaint = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    priority,
    address,
    latitude,
    longitude,
    images,
  } = req.body;

  if (!isNonEmptyString(title)) {
    throw new ApiError(400, 'Complaint title is required');
  }

  if (!isNonEmptyString(description)) {
    throw new ApiError(400, 'Complaint description is required');
  }

  if (category && !COMPLAINT_CATEGORIES.includes(category)) {
    throw new ApiError(
      400,
      `Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`
    );
  }

  if (priority && !COMPLAINT_PRIORITIES.includes(priority)) {
    throw new ApiError(
      400,
      `Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}`
    );
  }

  const { lat, lng } = parseCoordinates(latitude, longitude);
  const location = { type: 'Point', coordinates: [lng, lat] };

  const complaint = new Complaint({
    resident: req.user._id,
    title: title.trim(),
    description: description.trim(),
    category: category || 'Other',
    priority: priority || 'Medium',
    address: isNonEmptyString(address) ? address.trim() : '',
    location,
    images: Array.isArray(images) ? images.filter(isNonEmptyString) : [],
  });

  const analysis = await analyzeComplaint({
    complaint: {
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      location,
    },
  });

  complaint.duplicateAnalysis = {
    isPossibleDuplicate: analysis.isPossibleDuplicate,
    score: analysis.score,
    reason: analysis.reason,
    descriptionSimilarity: analysis.descriptionSimilarity,
    distanceMeters: analysis.distanceMeters,
    category: analysis.category,
    comparedWith: analysis.comparedWith,
    checkedAt: analysis.checkedAt,
  };

  if (analysis.isPossibleDuplicate && analysis.comparedWith) {
    complaint.isDuplicate = true;
    complaint.duplicateOf = analysis.comparedWith;
  }

  await complaint.save();

  await createNotification({
    recipient: req.user._id,
    title: 'Complaint submitted',
    message: `Your complaint ${complaint.trackingId} has been received and is pending review.`,
    type: 'complaint',
    complaint: complaint._id,
  });

  return sendResponse(res, 201, 'Complaint submitted successfully', {
    complaint,
    possibleDuplicate: analysis.isPossibleDuplicate
      ? {
          id: analysis.comparedWith,
          trackingId: analysis.trackingId,
          score: analysis.score,
          similarity: analysis.descriptionSimilarity,
          distanceMeters:
            analysis.distanceMeters === null
              ? null
              : Math.round(analysis.distanceMeters),
          reason: analysis.reason,
        }
      : null,
  });
});

const getMyComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { resident: req.user._id };

  if (req.query.status) {
    if (!COMPLAINT_STATUSES.includes(req.query.status)) {
      throw new ApiError(400, 'Invalid status filter');
    }
    filter.status = req.query.status;
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('duplicateOf', 'trackingId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'Complaints retrieved successfully', {
    complaints,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAllComplaints = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (req.query.status) {
    if (!COMPLAINT_STATUSES.includes(req.query.status)) {
      throw new ApiError(400, 'Invalid status filter');
    }
    filter.status = req.query.status;
  }

  if (req.query.category) {
    if (!COMPLAINT_CATEGORIES.includes(req.query.category)) {
      throw new ApiError(400, 'Invalid category filter');
    }
    filter.category = req.query.category;
  }

  if (req.query.priority) {
    if (!COMPLAINT_PRIORITIES.includes(req.query.priority)) {
      throw new ApiError(400, 'Invalid priority filter');
    }
    filter.priority = req.query.priority;
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { trackingId: regex },
      { title: regex },
      { description: regex },
      { address: regex },
    ];
  }

  const [complaints, total] = await Promise.all([
    Complaint.find(filter)
      .populate('resident', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Complaint.countDocuments(filter),
  ]);

  return sendResponse(res, 200, 'All complaints retrieved successfully', {
    complaints,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

const getComplaintById = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id).populate(
    'resident',
    'name email phone'
  );

  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const isOwner = complaint.resident._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not allowed to view this complaint');
  }

  if (complaint.duplicateOf) {
    await complaint.populate(
      'duplicateOf',
      isAdmin
        ? 'trackingId title description category status priority createdAt address location'
        : 'trackingId category status createdAt'
    );
  }

  return sendResponse(res, 200, 'Complaint retrieved successfully', {
    complaint,
  });
});

const getComplaintByTrackingId = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findOne({
    trackingId: req.params.trackingId.toUpperCase(),
  }).populate('resident', 'name email phone');

  if (!complaint) {
    throw new ApiError(404, 'Complaint not found for this tracking ID');
  }

  const isOwner = complaint.resident._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You are not allowed to track this complaint');
  }

  if (complaint.duplicateOf) {
    await complaint.populate(
      'duplicateOf',
      isAdmin
        ? 'trackingId title description category status priority createdAt address location'
        : 'trackingId category status createdAt'
    );
  }

  return sendResponse(res, 200, 'Complaint tracking retrieved successfully', {
    complaint,
  });
});

const updateComplaintStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;

  if (!COMPLAINT_STATUSES.includes(status)) {
    throw new ApiError(
      400,
      `Status must be one of: ${COMPLAINT_STATUSES.join(', ')}`
    );
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const previousStatus = complaint.status;
  const trimmedNote = isNonEmptyString(note) ? note.trim() : '';
  const statusChanged = previousStatus !== status;
  const hasImportantNote = Boolean(trimmedNote);

  if (!statusChanged && !hasImportantNote) {
    return sendResponse(res, 200, 'No complaint status changes detected', {
      complaint,
    });
  }

  complaint.status = status;

  if (status === 'Resolved') {
    complaint.resolvedAt = new Date();
  }

  if (statusChanged || hasImportantNote) {
    complaint.history.push({
      status,
      note:
        trimmedNote ||
        `Status changed from ${previousStatus} to ${status}`,
      changedBy: req.user._id,
      changedAt: new Date(),
    });
  }

  await complaint.save();

  if (statusChanged) {
    await createNotification({
      recipient: complaint.resident,
      title: status === 'Resolved' ? 'Complaint resolved' : 'Complaint status updated',
      message:
        status === 'Resolved'
          ? `Your complaint ${complaint.trackingId} has been marked as resolved.`
          : `Your complaint ${complaint.trackingId} status changed from "${previousStatus}" to "${status}".`,
      type: status === 'Resolved' ? 'resolved' : 'status',
      complaint: complaint._id,
    });
  }

  if (hasImportantNote) {
    await createNotification({
      recipient: complaint.resident,
      title: 'New update on your complaint',
      message: `Admin added an update on complaint ${complaint.trackingId}: ${trimmedNote}`,
      type: 'update',
      complaint: complaint._id,
    });
  }

  return sendResponse(res, 200, 'Complaint status updated successfully', {
    complaint,
  });
});

const assignComplaintPriority = asyncHandler(async (req, res) => {
  const { priority, note } = req.body;

  if (!COMPLAINT_PRIORITIES.includes(priority)) {
    throw new ApiError(
      400,
      `Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}`
    );
  }

  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) {
    throw new ApiError(404, 'Complaint not found');
  }

  const previousPriority = complaint.priority;
  const trimmedNote = isNonEmptyString(note) ? note.trim() : '';
  const priorityChanged = previousPriority !== priority;
  const hasImportantNote = Boolean(trimmedNote);

  if (!priorityChanged && !hasImportantNote) {
    return sendResponse(res, 200, 'No complaint priority changes detected', {
      complaint,
    });
  }

  complaint.priority = priority;

  if (priorityChanged || hasImportantNote) {
    complaint.history.push({
      status: complaint.status,
      note:
        trimmedNote ||
        `Priority changed from ${previousPriority} to ${priority}`,
      changedBy: req.user._id,
      changedAt: new Date(),
    });
  }

  await complaint.save();

  if (priorityChanged) {
    await createNotification({
      recipient: complaint.resident,
      title: 'Complaint priority updated',
      message: `Your complaint ${complaint.trackingId} priority changed from "${previousPriority}" to "${priority}".`,
      type: 'priority',
      complaint: complaint._id,
    });
  }

  if (hasImportantNote) {
    await createNotification({
      recipient: complaint.resident,
      title: 'New update on your complaint',
      message: `Admin added an update on complaint ${complaint.trackingId}: ${trimmedNote}`,
      type: 'update',
      complaint: complaint._id,
    });
  }

  return sendResponse(res, 200, 'Complaint priority updated successfully', {
    complaint,
  });
});

module.exports = {
  createComplaint,
  getMyComplaints,
  getAllComplaints,
  getComplaintById,
  getComplaintByTrackingId,
  updateComplaintStatus,
  assignComplaintPriority,
};
