const bcrypt = require('bcrypt');
const { generateToken } = require('../utils/jwt');
const db = require('../config/db');

const {
    findUserByEmail,
    findUserByPhone,
    createUser,
    createUserTx,
    createClientProfile
} = require('../models/userModel');

// Register a new user
const register = async (req, res) => {
    try {
        const { full_name, email, phone, password, role } = req.body;

        // Validate required fields
        if (!full_name || !phone || !password || !role) {
            return res.status(400).json({
                message: 'Full name, phone, password and role are required'
            });
        }

        // Check if email already exists
        if (email) {
            const existingEmail = await findUserByEmail(email);

            if (existingEmail) {
                return res.status(409).json({
                    message: 'Email already registered'
                });
            }
        }

        // Check if phone already exists
        const existingPhone = await findUserByPhone(phone);

        if (existingPhone) {
            return res.status(409).json({
                message: 'Phone number already registered'
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        let userId;

        if (role === 'Client') {
            // Client registration: create users + clients rows atomically so
            // the FK (cases.client_id → clients.client_id) is never broken.
            const connection = await db.getConnection();
            try {
                await connection.beginTransaction();
                userId = await createUserTx(connection, full_name, email || null, phone, hashedPassword, role);
                await createClientProfile(connection, userId);
                await connection.commit();
            } catch (txError) {
                await connection.rollback();
                throw txError;
            } finally {
                connection.release();
            }
        } else {
            // Lawyer / Advisor / Admin: existing behaviour unchanged.
            userId = await createUser(full_name, email || null, phone, hashedPassword, role);
        }

        return res.status(201).json({
            message: 'User registered successfully',
            user_id: userId
        });

    } catch (error) {
        console.error('Registration error:', error);

        return res.status(500).json({
            message: 'Server error during registration'
        });
    }
};

// User login
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({
                message: 'Email and password are required'
            });
        }

        // Find user
        const user = await findUserByEmail(email);

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Check account status
        if (user.status !== 'Active') {
            return res.status(403).json({
                message: 'Account is not active'
            });
        }

        // Compare password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = generateToken(user);

        // Login successful
        return res.status(200).json({
            message: 'Login successful',
            token: token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                status: user.status,
                is_verified: user.is_verified
            }
        });

    } catch (error) {
        console.error('Login error:', error);

        return res.status(500).json({
            message: 'Server error during login'
        });
    }
};

module.exports = {
    register,
    login
};
