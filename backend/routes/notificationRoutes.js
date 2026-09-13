const express = require('express');

const {
    getNotificationsController,
    getUnreadNotificationsController,
    markNotificationAsReadController,
    markAllNotificationsAsReadController
} = require('../controllers/notificationController');

const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getNotificationsController);
router.get('/unread', getUnreadNotificationsController);
router.put('/read-all', markAllNotificationsAsReadController);
router.put('/:notificationId/read', markNotificationAsReadController);

module.exports = router;
