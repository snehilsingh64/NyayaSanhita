const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const { authenticateToken } = require('./middleware/authMiddleware');
const { authorizeRoles } = require('./middleware/roleMiddleware');
const caseRoutes = require('./routes/caseRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);

// Protected test route
app.get('/api/test/protected', authenticateToken, (req, res) => {
    res.status(200).json({
        message: 'Protected route accessed successfully',
        user: req.user
    });
});

// Admin-only test route
app.get(
    '/api/test/admin',
    authenticateToken,
    authorizeRoles('Admin'),
    (req, res) => {
        res.status(200).json({
            message: 'Admin route accessed successfully',
            user: req.user
        });
    }
);

// Basic test route
app.get('/', (req, res) => {
    res.json({
        message: 'NyayaSanhita Backend API is running'
    });
});

// Test MySQL connection
db.query('SELECT 1')
    .then(() => {
        console.log('MySQL database connected successfully');
    })
    .catch((error) => {
        console.error('MySQL connection failed:', error.message);
    });

// Start server
app.listen(PORT, () => {
    console.log(`NyayaSanhita server running on port ${PORT}`);
});
