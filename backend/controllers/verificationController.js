const {
    getPendingVerifications,
    verifyVerification,
    rejectVerification,
    getVerificationHistory,
    getMyVerificationStatus,
    ensureLawyerProfile,
    ensureAdvisorProfile,
    submitVerification
} = require('../models/verificationModel');
const { createNotification } = require('../models/notificationModel');

const ADVISOR_TYPES = ['Senior Advocate', 'Retired Police Officer', 'Legal Consultant'];


// Get all pending verification requests
const getPendingVerificationsController = async (req, res) => {
    try {
        const verifications = await getPendingVerifications();

        res.status(200).json({
            message: 'Pending verifications retrieved successfully',
            verifications
        });

    } catch (error) {
        console.error('Get pending verifications error:', error);

        res.status(500).json({
            message: 'Failed to retrieve pending verifications'
        });
    }
};


// Verify a verification request
const verifyVerificationController = async (req, res) => {
    try {
        const { verificationId } = req.params;
        const { remarks } = req.body;

        const adminUserId = req.user.user_id;

        const verification = await verifyVerification(
            verificationId,
            adminUserId,
            remarks
        );

        try {
            const isLawyer = verification.verification_type === 'Lawyer';
            await createNotification(
                verification.user_id,
                'Verification Approved',
                `Your ${isLawyer ? 'advocate' : 'legal advisor'} verification was approved and your account is now activated.`,
                'Verification',
                null,
                '/verification'
            );
        } catch (notificationError) {
            console.error('Verification approval notification error:', notificationError);
        }

        res.status(200).json({
            message: 'Verification approved successfully',
            verification
        });

    } catch (error) {
        console.error('Verify verification error:', error);

        if (error.message === 'VERIFICATION_NOT_FOUND') {
            return res.status(404).json({
                message: 'Verification record not found'
            });
        }

        if (error.message === 'VERIFICATION_ALREADY_PROCESSED') {
            return res.status(400).json({
                message: 'Verification has already been processed'
            });
        }

        res.status(500).json({
            message: 'Failed to verify request'
        });
    }
};


// Reject a verification request
const rejectVerificationController = async (req, res) => {
    try {
        const { verificationId } = req.params;
        const { rejectionReason, remarks } = req.body;

        if (!rejectionReason) {
            return res.status(400).json({
                message: 'Rejection reason is required'
            });
        }

        const adminUserId = req.user.user_id;

        const verification = await rejectVerification(
            verificationId,
            adminUserId,
            rejectionReason,
            remarks
        );

        try {
            const trimmedReason = typeof rejectionReason === 'string' ? rejectionReason.trim() : rejectionReason;
            const isLawyer = verification.verification_type === 'Lawyer';
            await createNotification(
                verification.user_id,
                'Verification Not Approved',
                `Your ${isLawyer ? 'advocate' : 'legal advisor'} verification request was not approved for the following reason: "${trimmedReason}". Please review the reason and resubmit your verification.`,
                'Verification',
                null,
                '/verification'
            );
        } catch (notificationError) {
            console.error('Verification rejection notification error:', notificationError);
        }

        res.status(200).json({
            message: 'Verification rejected successfully',
            verification
        });

    } catch (error) {
        console.error('Reject verification error:', error);

        if (error.message === 'VERIFICATION_NOT_FOUND') {
            return res.status(404).json({
                message: 'Verification record not found'
            });
        }

        if (error.message === 'VERIFICATION_ALREADY_PROCESSED') {
            return res.status(400).json({
                message: 'Verification has already been processed'
            });
        }

        res.status(500).json({
            message: 'Failed to reject verification'
        });
    }
};

// Get verification history
const getVerificationHistoryController = async (req, res) => {
    try {
        const verifications = await getVerificationHistory();

        res.status(200).json({
            message: 'Verification history retrieved successfully',
            verifications
        });

    } catch (error) {
        console.error('Get verification history error:', error);

        res.status(500).json({
            message: 'Failed to retrieve verification history'
        });
    }
};

// Get my verification status
const getMyVerificationStatusController = async (req, res) => {
    try {
        const userId = req.user.user_id;
        const verification = await getMyVerificationStatus(userId);

        res.status(200).json({
            message: 'Verification status retrieved successfully',
            verification
        });

    } catch (error) {
        console.error('Get my verification status error:', error);

        res.status(500).json({
            message: 'Failed to retrieve verification status'
        });
    }
};

// Submit a professional verification request (Lawyer or Advisor only)
const submitVerificationController = async (req, res) => {
    try {
        const userId = req.user.user_id;
        const role = req.user.role; // 'Lawyer' or 'Advisor' from JWT

        const {
            // Lawyer fields
            barRegistrationNo,
            specialization,
            yearsOfExperience,
            courtOfPractice,
            // Advisor fields
            advisorType,
            // Shared profile fields
            city,
            state,
            // Verification document description fields
            documentName,
            documentType
        } = req.body;

        // Validate shared document fields
        if (!documentName || !String(documentName).trim()) {
            return res.status(400).json({ message: 'Document name is required' });
        }

        if (!documentType || !String(documentType).trim()) {
            return res.status(400).json({ message: 'Document type is required' });
        }

        if (role === 'Lawyer') {
            if (!barRegistrationNo || !String(barRegistrationNo).trim()) {
                return res.status(400).json({ message: 'Bar Registration Number is required' });
            }

            if (!specialization || !String(specialization).trim()) {
                return res.status(400).json({ message: 'Specialization is required' });
            }

            try {
                await ensureLawyerProfile(
                    userId,
                    String(barRegistrationNo).trim(),
                    String(specialization).trim(),
                    yearsOfExperience || 0,
                    courtOfPractice ? String(courtOfPractice).trim() : null,
                    city ? String(city).trim() : null,
                    state ? String(state).trim() : null
                );
            } catch (profileError) {
                // Duplicate bar_registration_no (unique constraint violation)
                if (profileError.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        message: 'This Bar Registration Number is already registered by another lawyer'
                    });
                }

                throw profileError;
            }

        } else if (role === 'Advisor') {
            if (!advisorType || !ADVISOR_TYPES.includes(advisorType)) {
                return res.status(400).json({
                    message: `Advisor type must be one of: ${ADVISOR_TYPES.join(', ')}`
                });
            }

            await ensureAdvisorProfile(
                userId,
                advisorType,
                specialization ? String(specialization).trim() : null,
                yearsOfExperience || 0,
                city ? String(city).trim() : null,
                state ? String(state).trim() : null
            );
        }

        const verification = await submitVerification(
            userId,
            role,                            // 'Lawyer' or 'Advisor' — matches verification.verification_type enum
            String(documentName).trim(),
            String(documentType).trim()
        );

        return res.status(201).json({
            message: 'Verification request submitted successfully',
            verification
        });

    } catch (error) {
        console.error('Submit verification error:', error);

        if (error.message === 'VERIFICATION_ALREADY_PENDING') {
            return res.status(409).json({
                message: 'You already have a pending verification request'
            });
        }

        if (error.message === 'VERIFICATION_ALREADY_VERIFIED') {
            return res.status(409).json({
                message: 'Your account is already verified'
            });
        }

        return res.status(500).json({
            message: 'Failed to submit verification request'
        });
    }
};

module.exports = {
    getPendingVerificationsController,
    verifyVerificationController,
    rejectVerificationController,
    getVerificationHistoryController,
    getMyVerificationStatusController,
    submitVerificationController
};