const db = require('../config/db');

const getPendingVerifications = async () => {
    const [rows] = await db.execute(`
        SELECT
            v.verification_id,
            v.user_id,
            u.full_name,
            u.email,
            u.phone,
            u.role,
            v.verification_type,
            v.document_name,
            v.document_type,
            v.file_path,
            v.status,
            v.submitted_at,
            v.verified_at,
            v.verified_by,
            v.remarks,
            v.rejection_reason,
            l.lawyer_id,
            la.advisor_id,
            COALESCE(l.lawyer_id, la.advisor_id) AS professional_id,
            l.bar_registration_no,
            l.bar_registration_no AS bar_registration_number,
            la.advisor_type,
            COALESCE(l.specialization, la.specialization) AS specialization,
            COALESCE(l.years_of_experience, la.years_of_experience) AS years_of_experience,
            l.court_of_practice,
            l.court_of_practice AS jurisdiction,
            COALESCE(l.city, la.city) AS city,
            COALESCE(l.state, la.state) AS state,
            COALESCE(l.verification_status, la.verification_status) AS profile_verification_status,
            l.available_for_cases,
            la.available_for_consultation
        FROM verification v
        JOIN users u ON v.user_id = u.user_id
        LEFT JOIN lawyers l ON v.user_id = l.user_id AND v.verification_type = 'Lawyer'
        LEFT JOIN legal_advisors la ON v.user_id = la.user_id AND v.verification_type = 'Advisor'
        WHERE v.status = ?
        ORDER BY v.submitted_at ASC
    `, ['Pending']);

    return rows;
};

const verifyVerification = async (
    verificationId,
    adminUserId,
    remarks = null
) => {
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [verificationRows] = await connection.execute(
            `SELECT
                verification_id,
                user_id,
                verification_type,
                status
             FROM verification
             WHERE verification_id = ?
             FOR UPDATE`,
            [verificationId]
        );

        if (verificationRows.length === 0) {
            throw new Error('VERIFICATION_NOT_FOUND');
        }

        const verification = verificationRows[0];

        if (verification.status !== 'Pending') {
            throw new Error('VERIFICATION_ALREADY_PROCESSED');
        }

        await connection.execute(
            `UPDATE verification
             SET status = 'Verified',
                 verified_by = ?,
                 remarks = ?,
                 rejection_reason = NULL,
                 verified_at = CURRENT_TIMESTAMP
             WHERE verification_id = ?`,
            [adminUserId, remarks, verificationId]
        );

        if (verification.verification_type === 'Lawyer') {
            await connection.execute(
                `UPDATE lawyers
                 SET verification_status = 'Verified'
                 WHERE user_id = ?`,
                [verification.user_id]
            );
        } else if (verification.verification_type === 'Advisor') {
            await connection.execute(
                `UPDATE legal_advisors
                 SET verification_status = 'Verified'
                 WHERE user_id = ?`,
                [verification.user_id]
            );
        }

        await connection.execute(
            `UPDATE users
             SET is_verified = 1
             WHERE user_id = ?`,
            [verification.user_id]
        );

        await connection.commit();
        return {
            ...verification,
            status: 'Verified'
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
};

const rejectVerification = async (
    verificationId,
    adminUserId,
    rejectionReason,
    remarks = null
) => {
    const trimmedReason = typeof rejectionReason === 'string' ? rejectionReason.trim() : '';

    if (!trimmedReason) {
        throw new Error('REJECTION_REASON_REQUIRED');
    }

    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        const [verificationRows] = await connection.execute(
            `SELECT
                verification_id,
                user_id,
                verification_type,
                status
             FROM verification
             WHERE verification_id = ?
             FOR UPDATE`,
            [verificationId]
        );

        if (verificationRows.length === 0) {
            throw new Error('VERIFICATION_NOT_FOUND');
        }

        const verification = verificationRows[0];

        if (verification.status !== 'Pending') {
            throw new Error('VERIFICATION_ALREADY_PROCESSED');
        }

        await connection.execute(
            `UPDATE verification
             SET status = 'Rejected',
                 verified_by = ?,
                 remarks = ?,
                 rejection_reason = ?,
                 verified_at = CURRENT_TIMESTAMP
             WHERE verification_id = ?`,
            [
                adminUserId,
                remarks,
                trimmedReason,
                verificationId
            ]
        );

        if (verification.verification_type === 'Lawyer') {
            await connection.execute(
                `UPDATE lawyers
                 SET verification_status = 'Rejected'
                 WHERE user_id = ?`,
                [verification.user_id]
            );
        } else if (verification.verification_type === 'Advisor') {
            await connection.execute(
                `UPDATE legal_advisors
                 SET verification_status = 'Rejected'
                 WHERE user_id = ?`,
                [verification.user_id]
            );
        }

        await connection.execute(
            `UPDATE users
             SET is_verified = 0
             WHERE user_id = ?`,
            [verification.user_id]
        );

        await connection.commit();

        return {
            ...verification,
            status: 'Rejected'
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
};

const getVerificationHistory = async () => {
    const [rows] = await db.execute(`
        SELECT
            v.verification_id,
            v.user_id,
            u.full_name,
            u.email,
            u.phone,
            v.verification_type,
            v.document_name,
            v.document_type,
            v.file_path,
            v.status,
            v.verified_by,
            admin.full_name AS verified_by_name,
            v.remarks,
            v.rejection_reason,
            v.submitted_at,
            v.verified_at
        FROM verification v
        JOIN users u
            ON v.user_id = u.user_id
        LEFT JOIN users admin
            ON v.verified_by = admin.user_id
        WHERE v.status IN ('Verified', 'Rejected')
        ORDER BY v.verified_at DESC
    `);

    return rows;
};

// Get the most recent verification record for the authenticated professional
const getMyVerificationStatus = async (userId) => {
    const [rows] = await db.execute(
        `SELECT
            v.verification_id,
            v.user_id,
            v.verification_type,
            v.document_name,
            v.document_type,
            v.status,
            v.remarks,
            v.rejection_reason,
            v.submitted_at,
            v.verified_at,
            l.bar_registration_no,
            COALESCE(l.specialization, la.specialization) AS specialization,
            COALESCE(l.years_of_experience, la.years_of_experience) AS years_of_experience,
            l.court_of_practice,
            COALESCE(l.city, la.city) AS city,
            COALESCE(l.state, la.state) AS state
         FROM verification v
         LEFT JOIN lawyers l ON v.user_id = l.user_id AND v.verification_type = 'Lawyer'
         LEFT JOIN legal_advisors la ON v.user_id = la.user_id AND v.verification_type = 'Advisor'
         WHERE v.user_id = ?
         ORDER BY v.submitted_at DESC, v.verification_id DESC
         LIMIT 1`,
        [userId]
    );

    return rows[0] || null;
};

// Create or update the lawyers profile row.
// Returns the lawyer_id of the existing or newly inserted row.
const ensureLawyerProfile = async (
    userId,
    barRegistrationNo,
    specialization,
    yearsOfExperience,
    courtOfPractice,
    city,
    state
) => {
    const [existing] = await db.execute(
        'SELECT lawyer_id, bar_registration_no FROM lawyers WHERE user_id = ?',
        [userId]
    );

    if (existing.length > 0) {
        // Ensure new bar_registration_no does not belong to another lawyer
        const [conflict] = await db.execute(
            'SELECT lawyer_id FROM lawyers WHERE bar_registration_no = ? AND user_id != ?',
            [barRegistrationNo, userId]
        );

        if (conflict.length > 0) {
            const error = new Error('Bar Registration Number already exists');
            error.code = 'ER_DUP_ENTRY';
            throw error;
        }

        await db.execute(
            `UPDATE lawyers
             SET bar_registration_no = ?,
                 specialization = ?,
                 years_of_experience = ?,
                 court_of_practice = ?,
                 city = ?,
                 state = ?,
                 verification_status = 'Pending'
             WHERE user_id = ?`,
            [
                barRegistrationNo,
                specialization,
                yearsOfExperience || 0,
                courtOfPractice || null,
                city || null,
                state || null,
                userId
            ]
        );

        return existing[0].lawyer_id;
    }

    // First-time lawyer profile creation
    const [conflict] = await db.execute(
        'SELECT lawyer_id FROM lawyers WHERE bar_registration_no = ?',
        [barRegistrationNo]
    );

    if (conflict.length > 0) {
        const error = new Error('Bar Registration Number already exists');
        error.code = 'ER_DUP_ENTRY';
        throw error;
    }

    const [result] = await db.execute(
        `INSERT INTO lawyers
            (user_id, bar_registration_no, specialization, years_of_experience,
             court_of_practice, city, state, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')`,
        [
            userId,
            barRegistrationNo,
            specialization,
            yearsOfExperience || 0,
            courtOfPractice || null,
            city || null,
            state || null
        ]
    );

    return result.insertId;
};

// Create or update the legal_advisors profile row.
// Returns the advisor_id of the existing or newly inserted row.
const ensureAdvisorProfile = async (
    userId,
    advisorType,
    specialization,
    yearsOfExperience,
    city,
    state
) => {
    const [existing] = await db.execute(
        'SELECT advisor_id FROM legal_advisors WHERE user_id = ?',
        [userId]
    );

    if (existing.length > 0) {
        await db.execute(
            `UPDATE legal_advisors
             SET advisor_type = ?,
                 specialization = ?,
                 years_of_experience = ?,
                 city = ?,
                 state = ?,
                 verification_status = 'Pending'
             WHERE user_id = ?`,
            [
                advisorType,
                specialization || null,
                yearsOfExperience || 0,
                city || null,
                state || null,
                userId
            ]
        );

        return existing[0].advisor_id;
    }

    // First-time legal advisor profile creation
    const [result] = await db.execute(
        `INSERT INTO legal_advisors
            (user_id, advisor_type, specialization, years_of_experience,
             city, state, verification_status)
         VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
        [
            userId,
            advisorType,
            specialization || null,
            yearsOfExperience || 0,
            city || null,
            state || null
        ]
    );

    return result.insertId;
};

// Submit a new verification request. Throws named errors on guard failures.
const submitVerification = async (
    userId,
    verificationType,
    documentName,
    documentType
) => {
    // Block duplicate Pending or Verified submissions
    const [existing] = await db.execute(
        `SELECT verification_id, status
         FROM verification
         WHERE user_id = ?
         ORDER BY submitted_at DESC, verification_id DESC
         LIMIT 1`,
        [userId]
    );

    if (existing.length > 0) {
        const latestStatus = existing[0].status;

        if (latestStatus === 'Pending') {
            throw new Error('VERIFICATION_ALREADY_PENDING');
        }

        if (latestStatus === 'Verified') {
            throw new Error('VERIFICATION_ALREADY_VERIFIED');
        }
    }

    // file_path is NOT NULL in schema. Since no file upload is used,
    // store a fixed placeholder so the column constraint is satisfied.
    const filePath = 'submitted-via-platform';

    const [result] = await db.execute(
        `INSERT INTO verification
            (user_id, verification_type, document_name, document_type, file_path)
         VALUES (?, ?, ?, ?, ?)`,
        [userId, verificationType, documentName, documentType, filePath]
    );

    const [rows] = await db.execute(
        `SELECT
            verification_id, user_id, verification_type,
            document_name, document_type, status, submitted_at
         FROM verification
         WHERE verification_id = ?`,
        [result.insertId]
    );

    return rows[0];
};

module.exports = {
    getPendingVerifications,
    verifyVerification,
    rejectVerification,
    getVerificationHistory,
    getMyVerificationStatus,
    ensureLawyerProfile,
    ensureAdvisorProfile,
    submitVerification
};