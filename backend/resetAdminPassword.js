const bcrypt = require('bcrypt');
const db = require('./config/db');

const newPassword = 'Admin@12345';

async function resetAdminPassword() {
    try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);

        await db.execute(
            'UPDATE users SET password = ? WHERE user_id = ?',
            [hashedPassword, 1]
        );

        console.log('Admin password reset successfully.');
        console.log('Admin email: admin@nyayasanhita.com');
        console.log('Temporary password:', newPassword);

    } catch (error) {
        console.error('Password reset failed:', error.message);
    } finally {
        process.exit();
    }
}

resetAdminPassword();