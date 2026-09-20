const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const caseRoutes = require('./routes/caseRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();

const PORT = process.env.PORT || 5000;

// Middleware
const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const allowedOrigins = [
    rawClientUrl.trim().replace(/\/+$/, ''),
    'https://nyaya-sanhita.vercel.app',
    'http://localhost:5173'
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const cleanOrigin = origin.trim().replace(/\/+$/, '');
        if (allowedOrigins.includes(cleanOrigin)) {
            return callback(null, true);
        }
        return callback(new Error('CORS not allowed for this origin'));
    },
    credentials: true
}));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/verification', verificationRoutes);
app.use('/api/cases', caseRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
// Basic root route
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
