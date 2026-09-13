const express = require('express');

const {
    sendMessageController,
    getCaseMessagesController,
    getWhatsAppContactsController
} = require('../controllers/messageController');

const { authenticateToken } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles('Client', 'Lawyer', 'Advisor'));

// Get direct text messages sent or received by the logged-in case participant.
router.get('/cases/:caseId', getCaseMessagesController);

// Send a direct text message to another participant in the same case.
router.post('/cases/:caseId', sendMessageController);

// Get permitted external WhatsApp links for the other case participants.
router.get('/cases/:caseId/whatsapp-contacts', getWhatsAppContactsController);

module.exports = router;
