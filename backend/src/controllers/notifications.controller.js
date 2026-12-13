import asyncHandler from '../utils/asyncHandler.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import * as notifications from '../services/notification.service.js';

export const list = asyncHandler(async (req, res) => sendSuccess(res, await notifications.listNotifications(req.user._id, req.query)));
export const unreadCount = asyncHandler(async (req, res) => sendSuccess(res, { count: await notifications.getUnreadCount(req.user._id) }));
export const markRead = asyncHandler(async (req, res) => sendSuccess(res, await notifications.markAsRead(req.user._id, req.params.id), 'Marked as read'));
export const markAllRead = asyncHandler(async (req, res) => sendSuccess(res, await notifications.markAllAsRead(req.user._id), 'All notifications marked as read'));

export const listAnnouncements = asyncHandler(async (req, res) => sendSuccess(res, await notifications.listAnnouncements(req.user, req.query)));
export const broadcast = asyncHandler(async (req, res) => sendCreated(res, await notifications.broadcastAnnouncement(req.user, req.body), 'Announcement sent'));
export const removeAnnouncement = asyncHandler(async (req, res) => sendSuccess(res, await notifications.deleteAnnouncement(req.user, req.params.id), 'Announcement deleted'));
