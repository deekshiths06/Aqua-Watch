const express = require('express');
const {
  getAnalytics,
  getIntelligent,
  getWaterPulse,
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/water-pulse', protect, getWaterPulse); // residents + admins (no personal data returned)
router.get('/intelligent', protect, authorize('admin'), getIntelligent);
router.get('/', protect, authorize('admin'), getAnalytics);

module.exports = router;
