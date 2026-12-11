const express = require('express');
const {
  createAnnouncement,
  getAnnouncements,
  getAnnouncementAreas,
} = require('../controllers/announcementController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/', getAnnouncements);
router.get('/areas', getAnnouncementAreas);
router.post('/', createAnnouncement);

module.exports = router;
