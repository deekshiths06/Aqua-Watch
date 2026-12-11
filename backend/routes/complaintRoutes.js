const express = require('express');
const {
  createComplaint,
  getMyComplaints,
  getAllComplaints,
  getComplaintById,
  getComplaintByTrackingId,
  updateComplaintStatus,
  assignComplaintPriority,
} = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router
  .route('/')
  .post(authorize('resident'), createComplaint)
  .get(authorize('admin'), getAllComplaints);

router.get('/my', authorize('resident'), getMyComplaints);
router.get('/track/:trackingId', getComplaintByTrackingId);

router.patch('/:id/status', authorize('admin'), updateComplaintStatus);
router.patch('/:id/priority', authorize('admin'), assignComplaintPriority);

router.get('/:id', getComplaintById);

module.exports = router;
