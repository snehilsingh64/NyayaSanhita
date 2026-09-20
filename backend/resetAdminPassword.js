const bcrypt = require('bcrypt');
const db = require('./config/db');

async function resetAdminPassword() {
    const newPassword = process.env.ADMIN_NEW_PASSWORD || process.argv[2];

    if (!newPassword) {
        console.error('Error: Password not provided.');
        console.error('Usage: ADMIN_NEW_PASSWORD=<password> node resetAdminPassword.js OR node resetAdminPassword.js <password>');
        process.exit(1);
    }

    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.execute(
            'UPDATE users SET password = ? WHERE user_id = ?',
            [hashedPassword, 1]
        );

        console.log('Admin password updated successfully.');

    } catch (error) {
        console.error('Password reset failed:', error.message);
    } finally {
        process.exit();
    }
}

resetAdminPassword();