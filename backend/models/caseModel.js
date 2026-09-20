const db = require('../config/db');

const createCase = async (
    clientId,
    caseTitle,
    caseDescription,
    caseCategory,
    priority,
    district,
    state,
    isConfidential = true
) => {
    const caseNumber = `NS-${Date.now()}`;

    const [result] = await db.execute(
        `INSERT INTO cases (
            case_number,
            client_id,
            case_title,
            case_description,
            case_category,
            priority,
            district,
            state,
            is_confidential
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            caseNumber,
            clientId,
            caseTitle,
            caseDescription,
            caseCategory,
            priority,
            district,
            state,
            isConfidential
        ]
    );

    const [rows] = await db.execute(
        `SELECT
            case_id,
            case_number,
            client_id,
            case_title,
            case_description,
            case_category,
            priority,
            status,
            district,
            state,
            admin_remarks,
            is_confidential,
            submission_date,
            last_updated,
            closed_date
         FROM cases
         WHERE case_id = ?`,
        [result.insertId]
    );

    return rows[0];
};

const getClientIdByUserId = async (userId) => {
    const [rows] = await db.execute(
        `SELECT client_id
         FROM clients
         WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

const getCasesByClientId = async (clientId) => {
    const [rows] = await db.execute(
        `SELECT
            c.case_id,
            c.case_number,
            c.case_title,
            c.case_description,
            c.case_category,
            c.priority,
            c.status,
            c.district,
            c.state,
            c.admin_remarks,
            c.is_confidential,
            c.submission_date,
            c.last_updated,
            c.closed_date,
            lawyer_user.full_name AS lawyer_name,
            lawyer_user.phone AS lawyer_phone,
            advisor_user.full_name AS advisor_name,
            advisor_user.phone AS advisor_phone
         FROM cases c
         LEFT JOIN lawyers l ON c.lawyer_id = l.lawyer_id
         LEFT JOIN users lawyer_user ON l.user_id = lawyer_user.user_id
         LEFT JOIN legal_advisors a ON c.advisor_id = a.advisor_id
         LEFT JOIN users advisor_user ON a.user_id = advisor_user.user_id
         WHERE c.client_id = ?
         ORDER BY c.submission_date DESC`,
        [clientId]
    );

    return rows;
};

const getLawyerIdByUserId = async (userId) => {
    const [rows] = await db.execute(
        `SELECT lawyer_id FROM lawyers WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

const getAdvisorIdByUserId = async (userId) => {
    const [rows] = await db.execute(
        `SELECT advisor_id FROM legal_advisors WHERE user_id = ?`,
        [userId]
    );

    return rows[0] || null;
};

const getAvailableProfessionals = async () => {
    const [lawyers] = await db.execute(
        `SELECT
            l.lawyer_id AS professional_id,
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            'Lawyer' AS professional_type
         FROM lawyers l
         JOIN users u ON l.user_id = u.user_id
         WHERE l.verification_status = 'Verified'
           AND u.role = 'Lawyer'
           AND u.is_verified = 1
           AND u.status = 'Active'
         ORDER BY u.full_name ASC`
    );

    const [advisors] = await db.execute(
        `SELECT
            a.advisor_id AS professional_id,
            u.user_id,
            u.full_name,
            u.email,
            u.phone,
            'Advisor' AS professional_type
         FROM legal_advisors a
         JOIN users u ON a.user_id = u.user_id
         WHERE a.verification_status = 'Verified'
           AND u.role = 'Advisor'
           AND u.is_verified = 1
           AND u.status = 'Active'
         ORDER BY u.full_name ASC`
    );

    return { lawyers, advisors };
};

const getVerifiedProfessionalById = async (professionalType, professionalId) => {
    const isLawyer = professionalType === 'Lawyer';
    const profileTable = isLawyer ? 'lawyers' : 'legal_advisors';
    const profileIdColumn = isLawyer ? 'lawyer_id' : 'advisor_id';
    const expectedRole = isLawyer ? 'Lawyer' : 'Advisor';

    const [rows] = await db.execute(
        `SELECT
            p.${profileIdColumn} AS professional_id,
            u.user_id,
            u.full_name,
            '${expectedRole}' AS professional_type
         FROM ${profileTable} p
         JOIN users u ON p.user_id = u.user_id
         WHERE p.${profileIdColumn} = ?
           AND p.verification_status = 'Verified'
           AND u.role = '${expectedRole}'
           AND u.is_verified = 1
           AND u.status = 'Active'`,
        [professionalId]
    );

    return rows[0] || null;
};

const assignProfessionalToCase = async (caseId, professionalType, professionalId) => {
    const column = professionalType === 'Lawyer' ? 'lawyer_id' : 'advisor_id';

    const [result] = await db.execute(
        `UPDATE cases SET ${column} = ? WHERE case_id = ?`,
        [professionalId, caseId]
    );

    return result.affectedRows ? getCaseById(caseId) : null;
};

const getClientUserIdByCaseId = async (caseId) => {
    const [rows] = await db.execute(
        `SELECT cl.user_id
         FROM cases c
         JOIN clients cl ON c.client_id = cl.client_id
         WHERE c.case_id = ?`,
        [caseId]
    );

    return rows[0]?.user_id || null;
};

const getCasesByLawyerId = async (lawyerId) => {
    const [rows] = await db.execute(
        `SELECT case_id, case_number, client_id, case_title, case_description,
                case_category, priority, status, district, state, admin_remarks,
                is_confidential, submission_date, last_updated, closed_date
         FROM cases
         WHERE lawyer_id = ?
         ORDER BY submission_date DESC`,
        [lawyerId]
    );

    return rows;
};

const getCasesByAdvisorId = async (advisorId) => {
    const [rows] = await db.execute(
        `SELECT case_id, case_number, client_id, case_title, case_description,
                case_category, priority, status, district, state, admin_remarks,
                is_confidential, submission_date, last_updated, closed_date
         FROM cases
         WHERE advisor_id = ?
         ORDER BY submission_date DESC`,
        [advisorId]
    );

    return rows;
};

const getCaseById = async (caseId) => {
    const [rows] = await db.execute(
        `SELECT
            c.case_id, c.case_number, c.client_id, c.lawyer_id, c.advisor_id,
            c.case_title, c.case_description, c.case_category, c.priority,
            c.status, c.district, c.state, c.admin_remarks, c.is_confidential,
            c.submission_date, c.last_updated, c.closed_date,
            client_user.full_name AS client_name,
            lawyer_user.full_name AS lawyer_name,
            advisor_user.full_name AS advisor_name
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

const getAllCases = async () => {
    const [rows] = await db.execute(
        `SELECT
            c.case_id,
            c.case_number,
            c.client_id,
            c.lawyer_id,
            c.advisor_id,
            u.full_name AS client_name,
            u.email AS client_email,
            u.phone AS client_phone,
            lawyer_user.full_name AS lawyer_name,
            advisor_user.full_name AS advisor_name,
            c.case_title,
            c.case_description,
            c.case_category,
            c.priority,
            c.status,
            c.district,
            c.state,
            c.admin_remarks,
            c.is_confidential,
            c.submission_date,
            c.last_updated,
            c.closed_date
         FROM cases c
         JOIN clients cl
             ON c.client_id = cl.client_id
         JOIN users u
             ON cl.user_id = u.user_id
         LEFT JOIN lawyers l
             ON c.lawyer_id = l.lawyer_id
         LEFT JOIN users lawyer_user
             ON l.user_id = lawyer_user.user_id
         LEFT JOIN legal_advisors a
             ON c.advisor_id = a.advisor_id
         LEFT JOIN users advisor_user
             ON a.user_id = advisor_user.user_id
         ORDER BY c.submission_date DESC`
    );

    return rows;
};

const updateCaseStatus = async (
    caseId,
    status,
    adminRemarks,
    updatedBy,
    updatedByRole
) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [caseRows] = await connection.execute(
            `SELECT status, admin_remarks
             FROM cases
             WHERE case_id = ?
             FOR UPDATE`,
            [caseId]
        );

        if (!caseRows[0]) {
            await connection.rollback();
            return null;
        }

        const previousStatus = caseRows[0].status;
        const currentAdminRemarks = caseRows[0].admin_remarks;

        // Admin updates admin_remarks on the cases table.
        // Lawyer status updates preserve existing Admin remarks intact on the cases table.
        const newAdminRemarks = updatedByRole === 'Admin'
            ? (adminRemarks !== undefined ? adminRemarks : currentAdminRemarks)
            : currentAdminRemarks;

        await connection.execute(
            `UPDATE cases
             SET
                status = ?,
                admin_remarks = ?,
                closed_date = CASE
                    WHEN ? = 'Closed' THEN CURRENT_TIMESTAMP
                    ELSE NULL
                END
             WHERE case_id = ?`,
            [status, newAdminRemarks, status, caseId]
        );

        if (previousStatus !== status) {
            await connection.execute(
                `INSERT INTO case_status_history (
                    case_id,
                    old_status,
                    new_status,
                    updated_by,
                    status_changed_by_role,
                    remarks
                ) VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    caseId,
                    previousStatus,
                    status,
                    updatedBy,
                    updatedByRole,
                    adminRemarks || null
                ]
            );
        }

        await connection.commit();
        return getCaseById(caseId);
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
};

const getCaseStatusHistory = async (caseId) => {
    const [rows] = await db.execute(
        `SELECT
            h.history_id,
            h.case_id,
            h.old_status,
            h.new_status,
            h.updated_by,
            h.status_changed_by_role,
            h.remarks,
            h.updated_at,
            u.full_name AS updated_by_name
         FROM case_status_history h
         LEFT JOIN users u ON h.updated_by = u.user_id
         WHERE h.case_id = ?
         ORDER BY h.updated_at DESC, h.history_id DESC`,
        [caseId]
    );

    return rows;
};

const updateClientCase = async (caseId, clientId, caseDetails) => {
    const [result] = await db.execute(
        `UPDATE cases
         SET case_title = ?, case_description = ?, case_category = ?,
             priority = ?, district = ?, state = ?, is_confidential = ?
         WHERE case_id = ? AND client_id = ? AND status = 'Submitted'`,
        [
            caseDetails.caseTitle,
            caseDetails.caseDescription,
            caseDetails.caseCategory,
            caseDetails.priority,
            caseDetails.district,
            caseDetails.state,
            caseDetails.isConfidential,
            caseId,
            clientId
        ]
    );

    return result.affectedRows ? getCaseById(caseId) : null;
};

const deleteClientCase = async (caseId, clientId) => {
    const [result] = await db.execute(
        `DELETE FROM cases
         WHERE case_id = ? AND client_id = ? AND status = 'Submitted'`,
        [caseId, clientId]
    );

    return result.affectedRows > 0;
};

module.exports = {
    createCase,
    getClientIdByUserId,
    getCasesByClientId,
    getLawyerIdByUserId,
    getAdvisorIdByUserId,
    getAvailableProfessionals,
    getVerifiedProfessionalById,
    assignProfessionalToCase,
    getClientUserIdByCaseId,
    getCasesByLawyerId,
    getCasesByAdvisorId,
    getCaseById,
    getAllCases,
    updateCaseStatus,
    getCaseStatusHistory,
    updateClientCase,
    deleteClientCase
};
