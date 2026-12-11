const Notification = require('../models/Notification');

const DEDUPE_WINDOW_MS = 60 * 1000;

const hasRecentNotification = async ({ recipient, complaint, announcement, type, title, message }) => {
  const since = new Date(Date.now() - DEDUPE_WINDOW_MS);
  const query = {
    recipient,
    type,
    title,
    message,
    createdAt: { $gte: since },
  };
  if (complaint) query.complaint = complaint;
  if (announcement) query.announcement = announcement;
  return Notification.exists(query);
};

const createNotification = async ({
  recipient,
  title,
  message,
  type = 'system',
  complaint = null,
  announcement = null,
  announcementCategory = '',
  announcementPriority = '',
}) => {
  if (!recipient || !title || !message) return null;

  const duplicate = await hasRecentNotification({ recipient, complaint, announcement, type, title, message });
  if (duplicate) return null;

  return Notification.create({
    recipient,
    title,
    message,
    type,
    complaint,
    announcement,
    announcementCategory,
    announcementPriority,
  });
};

const createAnnouncementNotifications = async ({ recipients, announcement }) => {
  if (!Array.isArray(recipients) || recipients.length === 0 || !announcement) return 0;

  const docs = recipients.map((recipient) => ({
    recipient,
    title: announcement.title,
    message: announcement.message,
    type: 'announcement',
    announcement: announcement._id,
    announcementCategory: announcement.category,
    announcementPriority: announcement.priority,
    isRead: false,
  }));

  // Avoid duplicates on retry: skip docs that already exist for same recipient+announcement.
  const existing = await Notification.find({
    announcement: announcement._id,
    recipient: { $in: recipients },
  }).select('recipient').lean();
  const existingSet = new Set(existing.map((n) => String(n.recipient)));
  const newDocs = docs.filter((d) => !existingSet.has(String(d.recipient)));
  if (newDocs.length === 0) return 0;

  const inserted = await Notification.insertMany(newDocs, { ordered: false });
  return inserted.length;
};

module.exports = { createNotification, createAnnouncementNotifications };
