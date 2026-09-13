const pool = require('../config/db');

// Find user by email
const findUserByEmail = async (email) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE email = ? LIMIT 1',
        [email]
    );

    return rows[0];
};

// Find user by phone
const findUserByPhone = async (phone) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE phone = ? LIMIT 1',
        [phone]
    );

    return rows[0];
};

// Find user by ID
const findUserById = async (userId) => {
    const [rows] = await pool.execute(
        'SELECT * FROM users WHERE user_id = ? LIMIT 1',
        [userId]
    );

    return rows[0];
};

// Create a new user
const createUser = async (
    fullName,
    email,
    phone,
    password,
    role
) => {
    const [result] = await pool.execute(
        `INSERT INTO users
        (full_name, email, phone, password, role)
        VALUES (?, ?, ?, ?, ?)`,
        [fullName, email, phone, password, role]
    );

    return result.insertId;
};

// Create a new user using an existing DB connection (for use inside a transaction)
const createUserTx = async (connection, fullName, email, phone, password, role) => {
    const [result] = await connection.execute(
        `INSERT INTO users (full_name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)`,
        [fullName, email, phone, password, role]
    );
    return result.insertId;
};

// Create the clients profile row for a newly registered Client user
const createClientProfile = async (connection, userId) => {
    await connection.execute(
        `INSERT INTO clients (user_id) VALUES (?)`,
        [userId]
    );
};

module.exports = {
    findUserByEmail,
    findUserByPhone,
    findUserById,
    createUser,
    createUserTx,
    createClientProfile
};