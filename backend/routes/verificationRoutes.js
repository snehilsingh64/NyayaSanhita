const express = require('express');

const {
    getPendingVerificationsController,
    verifyVerificationController,
    rejectVerificationController,
    getMyVerificationStatusController,
    submitVerificationController
} = require('../controllers/verificationController');

const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();


// Get the authenticated professional's own verification status
router.get(
    '/my-status',
    authenticateToken,
    authorizeRoles('Lawyer', 'Advisor'),
    getMyVerificationStatusController
);


// Submit a new verification request
router.post(
    '/submit',
    authenticateToken,
    authorizeRoles('Lawyer', 'Advisor'),
    submitVerificationController
);


// Get all pending verification requests (Admin only)
router.get(
    '/pending',
    authenticateToken,
    authorizeRoles('Admin'),
    getPendingVerificationsController
);


// Approve a verification request (Admin only)
router.put(
    '/:verificationId/approve',
    authenticateToken,
    authorizeRoles('Admin'),
    verifyVerificationController
);


// Reject a verification request (Admin only)
router.put(
    '/:verificationId/reject',
    authenticateToken,
    authorizeRoles('Admin'),
    rejectVerificationController
);


module.exports = router;