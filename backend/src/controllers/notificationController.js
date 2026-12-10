import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const { notifications, unreadCount, pagination } =
    await listUserNotifications(req.user._id, req.query);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications fetched successfully',
    data: { notifications, unreadCount },
    pagination,
  });
});

export const readNotification = asyncHandler(async (req, res) => {
  const notification = await markNotificationRead(req.params.id, req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification marked as read',
    data: notification,
  });
});

export const readAllNotifications = asyncHandler(async (req, res) => {
  await markAllNotificationsRead(req.user._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All notifications marked as read',
    data: null,
  });
});
