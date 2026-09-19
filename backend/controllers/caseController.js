const {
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
} = require('../models/caseModel');

const {
    createNotification,
    getAdminUserIds,
    getCaseParticipantUserIds
} = require('../models/notificationModel');

const allowedPriorities = ['Low', 'Medium', 'High'];

const isValidCaseId = (caseId) => {
    return Number.isInteger(Number(caseId)) && Number(caseId) > 0;
};

const isValidProfessionalId = (professionalId) => {
    return Number.isInteger(Number(professionalId)) && Number(professionalId) > 0;
};

const validateCaseDetails = (caseDetails) => {
    const requiredFields = [
        'caseTitle', 'caseDescription', 'caseCategory', 'district', 'state'
    ];

    if (
        requiredFields.some(
            (field) =>
                typeof caseDetails[field] !== 'string' ||
                !caseDetails[field].trim()
        )
    ) {
        return 'Required case details are missing';
    }

    if (
        caseDetails.caseTitle.length > 200 ||
        caseDetails.caseCategory.length > 100 ||
        caseDetails.district.length > 100 ||
        caseDetails.state.length > 100
    ) {
        return 'One or more case details exceed the allowed length';
    }

    if (
        caseDetails.priority !== undefined &&
        !allowedPriorities.includes(caseDetails.priority)
    ) {
        return 'Invalid case priority';
    }

    if (
        caseDetails.isConfidential !== undefined &&
        typeof caseDetails.isConfidential !== 'boolean'
    ) {
        return 'isConfidential must be true or false';
    }

    return null;
};


// Submit a new case
const createCaseController = async (req, res) => {
    try {
        const {
            caseTitle,
            caseDescription,
            caseCategory,
            priority,
            district,
            state,
            isConfidential
        } = req.body;

        const validationError = validateCaseDetails({
            caseTitle,
            caseDescription,
            caseCategory,
            priority,
            district,
            state,
            isConfidential
        });

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        // Get client ID using authenticated user's ID
        const client = await getClientIdByUserId(req.user.user_id);

        if (!client) {
            return res.status(404).json({
                message: 'Client profile not found'
            });
        }

        const newCase = await createCase(
            client.client_id,
            caseTitle,
            caseDescription,
            caseCategory,
            priority ?? 'Medium',
            district,
            state,
            isConfidential
        );

        try {
            await createNotification(
                req.user.user_id,
                'Case submitted successfully',
                `Your case ${newCase.case_number} has been submitted.`,
                'Case',
                newCase.case_id,
                `/cases/${newCase.case_id}`
            );

            const adminUserIds = await getAdminUserIds();

            await Promise.all(adminUserIds.map((adminUserId) =>
                createNotification(
                    adminUserId,
                    'New case submitted',
                    `A new case ${newCase.case_number} requires review.`,
                    'Case',
                    newCase.case_id,
                    `/cases/${newCase.case_id}`
                )
            ));
        } catch (notificationError) {
            console.error('Case notification error:', notificationError);
        }

        res.status(201).json({
            message: 'Case submitted successfully',
            case: newCase
        });

    } catch (error) {
        console.error('Create case error:', error);

        res.status(500).json({
            message: 'Failed to submit case'
        });
    }
};

// Get all cases submitted by the logged-in client
const getMyCasesController = async (req, res) => {
    try {
        // Get client ID using authenticated user's ID
        const client = await getClientIdByUserId(req.user.user_id);

        if (!client) {
            return res.status(404).json({
                message: 'Client profile not found'
            });
        }

        const cases = await getCasesByClientId(client.client_id);

        res.status(200).json({
            message: 'Client cases retrieved successfully',
            cases
        });

    } catch (error) {
        console.error('Get client cases error:', error);

        res.status(500).json({
            message: 'Failed to retrieve client cases'
        });
    }
};

// Get cases assigned to the logged-in lawyer or advisor
const getAssignedCasesController = async (req, res) => {
    try {
        let cases;

        if (req.user.role === 'Lawyer') {
            const lawyer = await getLawyerIdByUserId(req.user.user_id);

            if (!lawyer) {
                return res.status(404).json({
                    message: 'Lawyer profile not found'
                });
            }

            cases = await getCasesByLawyerId(lawyer.lawyer_id);
        } else {
            const advisor = await getAdvisorIdByUserId(req.user.user_id);

            if (!advisor) {
                return res.status(404).json({
                    message: 'Advisor profile not found'
                });
            }

            cases = await getCasesByAdvisorId(advisor.advisor_id);
        }

        return res.status(200).json({
            message: 'Assigned cases retrieved successfully',
            cases
        });

    } catch (error) {
        console.error('Get assigned cases error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve assigned cases'
        });
    }
};

// Get one case if the logged-in user is allowed to view it
const getCaseByIdController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const caseRecord = await getCaseById(caseId);

        if (!caseRecord) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (req.user.role === 'Client') {
            const client = await getClientIdByUserId(req.user.user_id);

            if (!client || client.client_id !== caseRecord.client_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case'
                });
            }
        }

        if (req.user.role === 'Lawyer') {
            const lawyer = await getLawyerIdByUserId(req.user.user_id);

            if (!lawyer || lawyer.lawyer_id !== caseRecord.lawyer_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case'
                });
            }
        }

        if (req.user.role === 'Advisor') {
            const advisor = await getAdvisorIdByUserId(req.user.user_id);

            if (!advisor || advisor.advisor_id !== caseRecord.advisor_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case'
                });
            }
        }

        return res.status(200).json({
            message: 'Case retrieved successfully',
            case: caseRecord
        });

    } catch (error) {
        console.error('Get case error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve case'
        });
    }
};

// Get all cases for Admin
const getAllCasesController = async (req, res) => {
    try {
        const cases = await getAllCases();

        res.status(200).json({
            message: 'All cases retrieved successfully',
            cases
        });

    } catch (error) {
        console.error('Get all cases error:', error);

        res.status(500).json({
            message: 'Failed to retrieve cases'
        });
    }
};

// Update case status by Admin or assigned Lawyer
const updateCaseStatusController = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { status, remarks, adminRemarks } = req.body;
        const finalRemarks = remarks !== undefined ? remarks : adminRemarks;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({
                message: 'Invalid case ID'
            });
        }

        // Validate required status
        if (!status) {
            return res.status(400).json({
                message: 'Case status is required'
            });
        }

        // Allowed case statuses
        const allowedStatuses = [
            'Submitted',
            'Under Review',
            'Lawyer Selected',
            'Accepted',
            'Rejected',
            'In Progress',
            'Closed'
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Invalid case status'
            });
        }

        const caseRecord = await getCaseById(caseId);

        if (!caseRecord) {
            return res.status(404).json({
                message: 'Case not found'
            });
        }

        // Lawyer-specific authorization & state transition validation
        if (req.user.role === 'Lawyer') {
            const lawyer = await getLawyerIdByUserId(req.user.user_id);

            if (!lawyer || lawyer.lawyer_id !== caseRecord.lawyer_id) {
                return res.status(403).json({
                    message: 'You do not have permission to update this case'
                });
            }

            const currentStatus = caseRecord.status;
            let isValidTransition = false;

            if (currentStatus === 'Lawyer Selected') {
                isValidTransition = status === 'Accepted' || status === 'Rejected';
            } else if (currentStatus === 'Accepted') {
                isValidTransition = status === 'In Progress';
            } else if (currentStatus === 'In Progress') {
                isValidTransition = status === 'Closed';
            }

            if (!isValidTransition) {
                return res.status(400).json({
                    message: `Invalid status transition from '${currentStatus}' to '${status}' for Lawyer`
                });
            }

            // Require a reason if declining/rejecting
            if (status === 'Rejected') {
                if (!finalRemarks || !String(finalRemarks).trim()) {
                    return res.status(400).json({
                        message: 'A reason is required when declining a case'
                    });
                }
            }
        }

        const updatedCase = await updateCaseStatus(
            caseId,
            status,
            finalRemarks,
            req.user.user_id,
            req.user.role
        );

        if (!updatedCase) {
            return res.status(404).json({
                message: 'Case not found'
            });
        }

        try {
            const participantUserIds = await getCaseParticipantUserIds(caseId);
            const adminUserIds = req.user.role === 'Lawyer' ? await getAdminUserIds() : [];
            const recipientUserIds = [...new Set([...participantUserIds, ...adminUserIds])].filter(
                (userId) => userId !== req.user.user_id
            );

            await Promise.all(recipientUserIds.map((userId) =>
                createNotification(
                    userId,
                    'Case status updated',
                    `Case ${updatedCase.case_number} status is now ${status}.`,
                    'Case',
                    updatedCase.case_id,
                    `/cases/${updatedCase.case_id}`
                )
            ));
        } catch (notificationError) {
            console.error('Case status notification error:', notificationError);
        }

        res.status(200).json({
            message: 'Case status updated successfully',
            case: updatedCase
        });

    } catch (error) {
        console.error('Update case status error:', error);

        res.status(500).json({
            message: 'Failed to update case status'
        });
    }
};

// Get status history for a case the logged-in user is permitted to view
const getCaseStatusHistoryController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const caseRecord = await getCaseById(caseId);

        if (!caseRecord) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (req.user.role === 'Client') {
            const client = await getClientIdByUserId(req.user.user_id);

            if (!client || client.client_id !== caseRecord.client_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case history'
                });
            }
        }

        if (req.user.role === 'Lawyer') {
            const lawyer = await getLawyerIdByUserId(req.user.user_id);

            if (!lawyer || lawyer.lawyer_id !== caseRecord.lawyer_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case history'
                });
            }
        }

        if (req.user.role === 'Advisor') {
            const advisor = await getAdvisorIdByUserId(req.user.user_id);

            if (!advisor || advisor.advisor_id !== caseRecord.advisor_id) {
                return res.status(403).json({
                    message: 'You do not have permission to view this case history'
                });
            }
        }

        const history = await getCaseStatusHistory(caseId);

        return res.status(200).json({
            message: 'Case status history retrieved successfully',
            history
        });
    } catch (error) {
        console.error('Get case status history error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve case status history'
        });
    }
};

// Get verified lawyers and advisors that an admin can assign to a case
const getAvailableProfessionalsController = async (req, res) => {
    try {
        const professionals = await getAvailableProfessionals();

        return res.status(200).json({
            message: 'Available professionals retrieved successfully',
            ...professionals
        });
    } catch (error) {
        console.error('Get available professionals error:', error);

        return res.status(500).json({
            message: 'Failed to retrieve available professionals'
        });
    }
};

// Assign a verified lawyer or advisor to a case
const assignCaseController = async (req, res) => {
    try {
        const { caseId } = req.params;
        const { professionalType, professionalId } = req.body;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        if (!['Lawyer', 'Advisor'].includes(professionalType)) {
            return res.status(400).json({
                message: 'professionalType must be Lawyer or Advisor'
            });
        }

        if (!isValidProfessionalId(professionalId)) {
            return res.status(400).json({
                message: 'A valid professional ID is required'
            });
        }

        const caseRecord = await getCaseById(caseId);

        if (!caseRecord) {
            return res.status(404).json({ message: 'Case not found' });
        }

        const professional = await getVerifiedProfessionalById(
            professionalType,
            Number(professionalId)
        );

        if (!professional) {
            return res.status(400).json({
                message: 'Selected professional does not exist, has the wrong role, or is not verified'
            });
        }

        const updatedCase = await assignProfessionalToCase(
            Number(caseId),
            professionalType,
            professional.professional_id
        );

        if (!updatedCase) {
            return res.status(404).json({ message: 'Case not found' });
        }

        try {
            const clientUserId = await getClientUserIdByCaseId(caseId);
            const assignmentLabel = professionalType === 'Lawyer'
                ? 'lawyer'
                : 'legal advisor';

            await Promise.all([
                createNotification(
                    professional.user_id,
                    'Case assigned to you',
                    `You have been assigned to case ${updatedCase.case_number}.`,
                    'Case',
                    updatedCase.case_id,
                    `/cases/${updatedCase.case_id}`
                ),
                clientUserId && createNotification(
                    clientUserId,
                    'Case professional assigned',
                    `${professional.full_name} has been assigned as your ${assignmentLabel} for case ${updatedCase.case_number}.`,
                    'Case',
                    updatedCase.case_id,
                    `/cases/${updatedCase.case_id}`
                )
            ].filter(Boolean));
        } catch (notificationError) {
            console.error('Case assignment notification error:', notificationError);
        }

        return res.status(200).json({
            message: `${professionalType} assigned successfully`,
            case: updatedCase,
            professional
        });
    } catch (error) {
        console.error('Assign case error:', error);

        return res.status(500).json({ message: 'Failed to assign case' });
    }
};

// Update a case while it is still submitted
const updateClientCaseController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const validationError = validateCaseDetails(req.body);

        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const client = await getClientIdByUserId(req.user.user_id);

        if (!client) {
            return res.status(404).json({ message: 'Client profile not found' });
        }

        const existingCase = await getCaseById(caseId);

        if (!existingCase) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (existingCase.client_id !== client.client_id) {
            return res.status(403).json({
                message: 'You do not have permission to update this case'
            });
        }

        if (existingCase.status !== 'Submitted') {
            return res.status(409).json({
                message: 'Only submitted cases can be edited'
            });
        }

        const updatedCase = await updateClientCase(caseId, client.client_id, {
            ...req.body,
            priority: req.body.priority ?? 'Medium',
            isConfidential: req.body.isConfidential ?? true
        });

        return res.status(200).json({
            message: 'Case updated successfully',
            case: updatedCase
        });

    } catch (error) {
        console.error('Update case error:', error);

        return res.status(500).json({ message: 'Failed to update case' });
    }
};

// Delete a case while it is still submitted
const deleteClientCaseController = async (req, res) => {
    try {
        const { caseId } = req.params;

        if (!isValidCaseId(caseId)) {
            return res.status(400).json({ message: 'Invalid case ID' });
        }

        const client = await getClientIdByUserId(req.user.user_id);

        if (!client) {
            return res.status(404).json({ message: 'Client profile not found' });
        }

        const existingCase = await getCaseById(caseId);

        if (!existingCase) {
            return res.status(404).json({ message: 'Case not found' });
        }

        if (existingCase.client_id !== client.client_id) {
            return res.status(403).json({
                message: 'You do not have permission to delete this case'
            });
        }

        if (existingCase.status !== 'Submitted') {
            return res.status(409).json({
                message: 'Only submitted cases can be deleted'
            });
        }

        const wasDeleted = await deleteClientCase(caseId, client.client_id);

        if (!wasDeleted) {
            return res.status(409).json({
                message: 'Case could not be deleted because it was updated simultaneously'
            });
        }

        return res.status(200).json({ message: 'Case deleted successfully' });

    } catch (error) {
        console.error('Delete case error:', error);

        return res.status(500).json({ message: 'Failed to delete case' });
    }
};

module.exports = {
    createCaseController,
    getMyCasesController,
    getAssignedCasesController,
    getCaseByIdController,
    getAllCasesController,
    getCaseStatusHistoryController,
    getAvailableProfessionalsController,
    assignCaseController,
    updateCaseStatusController,
    updateClientCaseController,
    deleteClientCaseController
};
