const express = require('express');

const {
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
} = require('../controllers/caseController');

const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();


// Submit a new case
router.post(
    '/',
    authenticateToken,
    authorizeRoles('Client'),
    createCaseController
);


// Get cases submitted by the logged-in client
router.get(
    '/my-cases',
    authenticateToken,
    authorizeRoles('Client'),
    getMyCasesController
);


// Get cases assigned to the logged-in lawyer or advisor
router.get(
    '/assigned',
    authenticateToken,
    authorizeRoles('Lawyer', 'Advisor'),
    getAssignedCasesController
);


// Get all cases for Admin
router.get(
    '/all',
    authenticateToken,
    authorizeRoles('Admin'),
    getAllCasesController
);

// Get verified lawyers and legal advisors available for assignment
router.get(
    '/professionals',
    authenticateToken,
    authorizeRoles('Admin'),
    getAvailableProfessionalsController
);

// Assign a verified lawyer or legal advisor to a case
router.put(
    '/:caseId/assign',
    authenticateToken,
    authorizeRoles('Admin'),
    assignCaseController
);

// Get status history for a case the logged-in user can access
router.get(
    '/:caseId/history',
    authenticateToken,
    authorizeRoles('Client', 'Lawyer', 'Advisor', 'Admin'),
    getCaseStatusHistoryController
);


// Get one case for its client, assigned lawyer/advisor, or Admin
router.get(
    '/:caseId',
    authenticateToken,
    authorizeRoles('Client', 'Lawyer', 'Advisor', 'Admin'),
    getCaseByIdController
);


// Update a submitted case owned by the logged-in client
router.put(
    '/:caseId',
    authenticateToken,
    authorizeRoles('Client'),
    updateClientCaseController
);


// Update case status by Admin or assigned Lawyer
router.put(
    '/:caseId/status',
    authenticateToken,
    authorizeRoles('Admin', 'Lawyer'),
    updateCaseStatusController
);


// Delete a submitted case owned by the logged-in client
router.delete(
    '/:caseId',
    authenticateToken,
    authorizeRoles('Client'),
    deleteClientCaseController
);


module.exports = router;
