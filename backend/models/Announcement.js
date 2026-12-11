const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    message: { type: String, required: true, trim: true, maxlength: 4000 },
    category: {
      type: String,
      enum: [
        'Water Supply Interruption',
        'Pipeline Leakage',
        'Maintenance Notice',
        'Emergency Alert',
        'Supply Restoration',
        'General Announcement',
      ],
      required: true,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    recipientType: { type: String, enum: ['all', 'area'], required: true },
    area: { type: String, trim: true, default: '' },
    recipientCount: { type: Number, default: 0 },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

announcementSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Announcement', announcementSchema);
module.exports.ANNOUNCEMENT_CATEGORIES = announcementSchema.path('category').enumValues;
module.exports.ANNOUNCEMENT_PRIORITIES = announcementSchema.path('priority').enumValues;
