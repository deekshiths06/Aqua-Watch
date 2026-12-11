export const CATEGORIES = [
  'Leakage',
  'No Supply',
  'Low Pressure',
  'Contaminated Water',
  'Meter Issue',
  'Billing',
  'Other',
];

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'];

export const STATUS_COLORS = {
  Pending: '#b8770a',
  'In Progress': '#0a66c2',
  Resolved: '#14875c',
  Rejected: '#cf3b3b',
};

export const STATUS_BADGE_CLASS = {
  Pending: 'badge-pending',
  'In Progress': 'badge-progress',
  Resolved: 'badge-resolved',
  Rejected: 'badge-rejected',
};

export const PRIORITY_BADGE_CLASS = {
  Low: 'badge-low',
  Medium: 'badge-medium',
  High: 'badge-high',
  Critical: 'badge-critical',
};

export const DEFAULT_MAP_CENTER = [18.5204, 73.8567];
