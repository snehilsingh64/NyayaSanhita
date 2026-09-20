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

const ensureVerificationApprovalNotification = async (userId) => {
    try {
        // 1. Perform a quick pre-check using the existing pool
        const [quickRows] = await db.execute(
            `SELECT notification_id
             FROM notifications
             WHERE user_id = ? AND title = 'Verification Approved'
             LIMIT 1`,
            [userId]
        );

        if (quickRows.length > 0) {
            return false;
        }

        // 2. Acquire a dedicated connection
        const connection = await db.getConnection();
        const lockName = `verif_notif_${userId}`;
        let lockAcquired = false;

        try {
            // 3. Use a user-specific MySQL named lock
            const [lockRows] = await connection.execute(
                'SELECT GET_LOCK(?, 5) AS lock_status',
                [lockName]
            );
            lockAcquired = lockRows[0] && lockRows[0].lock_status === 1;

            // 4. If the lock is not acquired: log warning and return false
            if (!lockAcquired) {
                console.warn(`[ensureVerificationApprovalNotification] Could not acquire lock ${lockName} for user ${userId}`);
                return false;
            }

            // 5. After acquiring the lock, perform a second existence check on the same dedicated connection
            const [existingRows] = await connection.execute(
                `SELECT notification_id
                 FROM notifications
                 WHERE user_id = ? AND title = 'Verification Approved'
                 LIMIT 1`,
                [userId]
            );

            // 6. If the notification already exists: return false (lock released in finally)
            if (existingRows.length > 0) {
                return false;
            }

            // 7. Verify the user through the existing database tables
            const [verifRows] = await connection.execute(
                `SELECT v.verification_type, v.status
                 FROM verification v
                 JOIN users u ON v.user_id = u.user_id
                 WHERE v.user_id = ? AND v.status = 'Verified' AND u.is_verified = 1
                 ORDER BY v.submitted_at DESC, v.verification_id DESC
                 LIMIT 1`,
                [userId]
            );

            // 8. If the user is not verified: do not insert, return false
            if (verifRows.length === 0) {
                return false;
            }

            const verification = verifRows[0];
            const isLawyer = verification.verification_type === 'Lawyer';
            const title = 'Verification Approved';
            const message = isLawyer
                ? 'Your advocate verification was approved and your account is now activated.'
                : 'Your legal advisor verification was approved and your account is now activated.';

            // 9. Insert exactly one notification with database default for is_read
            await connection.execute(
                `INSERT INTO notifications (
                    user_id,
                    title,
                    message,
                    notification_type,
                    related_case_id,
                    action_url
                )
                VALUES (?, ?, ?, 'Verification', NULL, '/verification')`,
                [userId, title, message]
            );

            return true;

        } catch (innerError) {
            console.error(`[ensureVerificationApprovalNotification] Unexpected error inside critical section for user ${userId}:`, innerError);
            return false;
        } finally {
            // 10. Call RELEASE_LOCK(?) on the same connection if acquired, and always call connection.release()
            if (lockAcquired) {
                try {
                    await connection.execute('SELECT RELEASE_LOCK(?)', [lockName]);
                } catch (releaseError) {
                    console.error(`[ensureVerificationApprovalNotification] Error releasing lock ${lockName}:`, releaseError);
                }
            }
            connection.release();
        }

    } catch (outerError) {
        console.error(`[ensureVerificationApprovalNotification] Unexpected error for user ${userId}:`, outerError);
        return false;
    }
};

module.exports = {
    createNotification,
    getNotificationsByUserId,
    getUnreadNotificationsByUserId,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    getAdminUserIds,
    getCaseParticipantUserIds,
    ensureVerificationApprovalNotification
};
