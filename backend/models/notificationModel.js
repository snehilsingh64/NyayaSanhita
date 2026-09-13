const db = require('../config/db');

const createNotification = async (
    userId,
    title,
    message,
    notificationType = 'System',
    relatedCaseId = null,
    actionUrl = null
) => {
    const [result] = await db.execute(
        `INSERT INTO notifications (
            user_id,
            title,
            message,
            notification_type,
            related_case_id,
            action_url
        )
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
            userId,
            title,
            message,
            notificationType,
            relatedCaseId,
            actionUrl
        ]
    );

    return result.insertId;
};

const getNotificationsByUserId = async (userId) => {
    const [rows] = await db.execute(
        `SELECT
            notification_id,
            title,
            message,
            notification_type,
            related_case_id,
            action_url,
            is_read,
            created_at,
            expires_at
         FROM notifications
         WHERE user_id = ?
         ORDER BY is_read ASC, created_at DESC`,
        [userId]
    );

    return rows;
};

const getUnreadNotificationsByUserId = async (userId) => {
    const [rows] = await db.execute(
        `SELECT
            notification_id,
            title,
            message,
            notification_type,
            related_case_id,
            action_url,
            is_read,
            created_at,
            expires_at
         FROM notifications
         WHERE user_id = ? AND is_read = 0
         ORDER BY created_at DESC`,
        [userId]
    );

    return rows;
};

const markNotificationAsRead = async (notificationId, userId) => {
    const [result] = await db.execute(
        `UPDATE notifications
         SET is_read = 1
         WHERE notification_id = ? AND user_id = ?`,
        [notificationId, userId]
    );

    return result.affectedRows > 0;
};

const markAllNotificationsAsRead = async (userId) => {
    const [result] = await db.execute(
        `UPDATE notifications
         SET is_read = 1
         WHERE user_id = ? AND is_read = 0`,
        [userId]
    );

    return result.affectedRows;
};

const getAdminUserIds = async () => {
    const [rows] = await db.execute(
        `SELECT user_id
         FROM users
         WHERE role = 'Admin' AND status = 'Active'`
    );

    return rows.map((row) => row.user_id);
};

const getCaseParticipantUserIds = async (caseId) => {
    const [rows] = await db.execute(
        `SELECT
            client_user.user_id AS client_user_id,
            lawyer_user.user_id AS lawyer_user_id,
            advisor_user.user_id AS advisor_user_id
         FROM cases c
         JOIN clients cl ON c.client_id = cl.client_id
         JOIN users client_user ON cl.user_id = client_user.user_id
         LEFT JOIN lawyers l ON c.lawyer_id = l.lawyer_id
         LEFT JOIN users lawyer_user ON l.user_id = lawyer_user.user_id
         LEFT JOIN legal_advisors a ON c.advisor_id = a.advisor_id
         LEFT JOIN users advisor_user ON a.user_id = advisor_user.user_id
         WHERE c.case_id = ?`,
        [caseId]
    );

    if (!rows[0]) {
        return [];
    }

    return [...new Set([
        rows[0].client_user_id,
        rows[0].lawyer_user_id,
        rows[0].advisor_user_id
    ].filter(Boolean))];
};

module.exports = {
    createNotification,
    getNotificationsByUserId,
    getUnreadNotificationsByUserId,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getAdminUserIds,
    getCaseParticipantUserIds
};
