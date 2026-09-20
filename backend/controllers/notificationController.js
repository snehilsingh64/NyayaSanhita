const {
    getNotificationsByUserId,
    getUnreadNotificationsByUserId,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    ensureVerificationApprovalNotification
} = require('../models/notificationModel');

const isValidNotificationId = (notificationId) => {
    return Number.isInteger(Number(notificationId)) && Number(notificationId) > 0;
};

const getNotificationsController = async (req, res) => {
    try {
        let notifications = await getNotificationsByUserId(req.user.user_id);

        const hasApprovalNotification = notifications.some(
            (notification) => notification.title === 'Verification Approved'
        );

        if (!hasApprovalNotification) {
            const wasBackfilled = await ensureVerificationApprovalNotification(req.user.user_id);
            if (wasBackfilled) {
                notifications = await getNotificationsByUserId(req.user.user_id);
            }
        }

        return res.status(200).json({
            message: 'Notifications retrieved successfully',
            notifications
        });

    } catch (error) {
        console.error('Get notifications error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve notifications'
        });
    }
};

const getUnreadNotificationsController = async (req, res) => {
    try {
        const notifications = await getUnreadNotificationsByUserId(req.user.user_id);

        return res.status(200).json({
            message: 'Unread notifications retrieved successfully',
            notifications
        });

    } catch (error) {
        console.error('Get unread notifications error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve unread notifications'
        });
    }
};

const markNotificationAsReadController = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!isValidNotificationId(notificationId)) {
            return res.status(400).json({ message: 'Invalid notification ID' });
        }

        const wasUpdated = await markNotificationAsRead(
            notificationId,
            req.user.user_id
        );

        if (!wasUpdated) {
            return res.status(404).json({
                message: 'Notification not found'
            });
        }

        return res.status(200).json({
            message: 'Notification marked as read'
        });

    } catch (error) {
        console.error('Mark notification as read error:', error);

        return res.status(500).json({
            message: 'Failed to update notification'
        });
    }
};

const markAllNotificationsAsReadController = async (req, res) => {
    try {
        const updatedCount = await markAllNotificationsAsRead(req.user.user_id);

        return res.status(200).json({
            message: 'Notifications marked as read',
            updated_count: updatedCount
        });

    } catch (error) {
        console.error('Mark all notifications as read error:', error);

        return res.status(500).json({
            message: 'Failed to update notifications'
        });
    }
};

module.exports = {
    getNotificationsController,
    getUnreadNotificationsController,
    markNotificationAsReadController,
    markAllNotificationsAsReadController
};
