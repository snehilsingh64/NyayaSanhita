const db = require('../config/db');

// Get the users who are connected to a case through their profiles.
const getCaseParticipants = async (caseId) => {
    const [rows] = await db.execute(
        `SELECT
            c.case_id,
            client_user.user_id AS client_user_id,
            client_user.full_name AS client_name,
            client_user.phone AS client_phone,
            lawyer_user.user_id AS lawyer_user_id,
            lawyer_user.full_name AS lawyer_name,
            lawyer_user.phone AS lawyer_phone,
            advisor_user.user_id AS advisor_user_id,
            advisor_user.full_name AS advisor_name,
            advisor_user.phone AS advisor_phone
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

    return rows[0] || null;
};

const createMessage = async (caseId, senderId, receiverId, messageText) => {
    const [result] = await db.execute(
        `INSERT INTO messages (
            case_id,
            sender_id,
            receiver_id,
            message_text,
            message_type
        )
        VALUES (?, ?, ?, ?, 'Text')`,
        [caseId, senderId, receiverId, messageText]
    );

    const [rows] = await db.execute(
        `SELECT
            m.message_id,
            m.case_id,
            m.sender_id,
            sender.full_name AS sender_name,
            m.receiver_id,
            receiver.full_name AS receiver_name,
            m.message_text,
            m.message_type,
            m.is_read,
            m.sent_at
         FROM messages m
         JOIN users sender ON m.sender_id = sender.user_id
         JOIN users receiver ON m.receiver_id = receiver.user_id
         WHERE m.message_id = ?`,
        [result.insertId]
    );

    return rows[0];
};

const getMessagesForCaseParticipant = async (caseId, userId) => {
    const [rows] = await db.execute(
        `SELECT
            m.message_id,
            m.case_id,
            m.sender_id,
            sender.full_name AS sender_name,
            m.receiver_id,
            receiver.full_name AS receiver_name,
            m.message_text,
            m.message_type,
            m.is_read,
            m.sent_at
         FROM messages m
         JOIN users sender ON m.sender_id = sender.user_id
         JOIN users receiver ON m.receiver_id = receiver.user_id
         WHERE m.case_id = ?
           AND m.message_type = 'Text'
           AND m.deleted_for_everyone = 0
           AND (m.sender_id = ? OR m.receiver_id = ?)
         ORDER BY m.sent_at ASC, m.message_id ASC`,
        [caseId, userId, userId]
    );

    return rows;
};

const markReceivedMessagesAsRead = async (caseId, userId) => {
    await db.execute(
        `UPDATE messages
         SET is_read = 1
         WHERE case_id = ?
           AND receiver_id = ?
           AND message_type = 'Text'
           AND deleted_for_everyone = 0`,
        [caseId, userId]
    );
};

module.exports = {
    getCaseParticipants,
    createMessage,
    getMessagesForCaseParticipant,
    markReceivedMessagesAsRead
};
