import { Notification } from '../models/index.js';
import AppError from '../utils/AppError.js';
import {
  buildPaginationMeta,
  getPaginationParams,
} from '../utils/paginationUtils.js';

export const createNotification = async ({
  recipient,
  title,
  message,
  type = 'general',
  relatedId = null,
  relatedModel = null,
}) => {
  if (!recipient) return null;
  return Notification.create({
    recipient,
    title,
    message,
    type,
    relatedId,
    relatedModel,
  });
};

export const createNotifications = async (items = []) => {
  const validItems = items.filter((item) => item && item.recipient);
  if (validItems.length === 0) return [];
  return Notification.insertMany(validItems);
};

export const listUserNotifications = async (userId, query = {}) => {
  const { page, limit, skip } = getPaginationParams(query);
  const filter = { recipient: userId };

  if (query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: userId, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    pagination: buildPaginationMeta(page, limit, total),
  };
};

export const markNotificationRead = async (notificationId, userId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.recipient.toString() !== userId.toString()) {
    throw new AppError('Access denied: cannot modify another user notification', 403);
  }

  notification.isRead = true;
  await notification.save();
  return notification;
};

export const markAllNotificationsRead = async (userId) => {
  await Notification.updateMany(
    { recipient: userId, isRead: false },
    { $set: { isRead: true } }
  );
};
