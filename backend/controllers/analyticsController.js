const Complaint = require('../models/Complaint');
const asyncHandler = require('../utils/asyncHandler');
const sendResponse = require('../utils/sendResponse');
const { getIntelligentAnalysis } = require('../services/complaintAnalysis');
const { getCommunityWaterPulse } = require('../services/waterPulseService');

const groupCount = (field) =>
  Complaint.aggregate([
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $project: { _id: 0, label: '$_id', count: 1 } },
  ]);

const getAnalytics = asyncHandler(async (req, res) => {
  const [total, byStatus, byCategory, byPriority, recent] = await Promise.all([
    Complaint.countDocuments(),
    groupCount('status'),
    groupCount('category'),
    groupCount('priority'),
    Complaint.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: '$_id', count: 1 } },
    ]),
  ]);

  return sendResponse(res, 200, 'Analytics retrieved successfully', {
    totalComplaints: total,
    byStatus,
    byCategory,
    byPriority,
    lastSevenDays: recent,
  });
});

const getIntelligent = asyncHandler(async (req, res) => {
  const analysis = await getIntelligentAnalysis();
  return sendResponse(res, 200, 'Intelligent analysis retrieved successfully', analysis);
});

const getWaterPulse = asyncHandler(async (req, res) => {
  const { from, to, category, status, limit } = req.query;
  const pulse = await getCommunityWaterPulse({ from, to, category, status, limit });
  return sendResponse(res, 200, 'Community Water Pulse retrieved successfully', pulse);
});

module.exports = { getAnalytics, getIntelligent, getWaterPulse };
