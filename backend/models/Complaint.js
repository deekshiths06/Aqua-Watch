const mongoose = require('mongoose');
const crypto = require('crypto');

const COMPLAINT_CATEGORIES = [
  'Leakage',
  'No Supply',
  'Low Pressure',
  'Contaminated Water',
  'Meter Issue',
  'Billing',
  'Other',
];

const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];

const historySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const duplicateAnalysisSchema = new mongoose.Schema(
  {
    isPossibleDuplicate: {
      type: Boolean,
      default: false,
    },
    score: {
      type: Number,
      default: 0,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    descriptionSimilarity: {
      type: Number,
      default: 0,
    },
    distanceMeters: {
      type: Number,
      default: null,
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    comparedWith: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    checkedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      unique: true,
      index: true,
    },
    resident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      enum: COMPLAINT_CATEGORIES,
      default: 'Other',
      index: true,
    },
    priority: {
      type: String,
      enum: COMPLAINT_PRIORITIES,
      default: 'Medium',
      index: true,
    },
    status: {
      type: String,
      enum: COMPLAINT_STATUSES,
      default: 'Pending',
      index: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
        validate: {
          validator: (value) => Array.isArray(value) && value.length === 2,
          message: 'Location coordinates must be [longitude, latitude]',
        },
      },
    },
    images: {
      type: [String],
      default: [],
    },
    history: {
      type: [historySchema],
      default: [],
    },
    isDuplicate: {
      type: Boolean,
      default: false,
    },
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    duplicateAnalysis: {
      type: duplicateAnalysisSchema,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

complaintSchema.index({ location: '2dsphere' });

complaintSchema.pre('validate', function assignTrackingId() {
  if (!this.trackingId) {
    this.trackingId = `AW-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;
  }
});

complaintSchema.pre('save', function seedHistory() {
  if (this.isNew && this.history.length === 0) {
    this.history.push({
      status: this.status,
      note: 'Complaint submitted',
      changedBy: this.resident,
      changedAt: new Date(),
    });
  }
});

const Complaint = mongoose.model('Complaint', complaintSchema);

module.exports = Complaint;
module.exports.COMPLAINT_CATEGORIES = COMPLAINT_CATEGORIES;
module.exports.COMPLAINT_PRIORITIES = COMPLAINT_PRIORITIES;
module.exports.COMPLAINT_STATUSES = COMPLAINT_STATUSES;
