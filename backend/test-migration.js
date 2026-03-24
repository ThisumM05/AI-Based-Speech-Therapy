/**
 * test-migration.js
 * Simulates what the server does at startup to verify the fallback works.
 */
'use strict';

async function test() {
    const { models } = require('./models');
    const { DataTypes } = require('sequelize');
    const sequelize = models.sequelize;
    const UserModel = models.User;

    console.log('\n=== BEFORE migration ===');
    console.log('User attributes:', Object.keys(UserModel.rawAttributes).join(', '));

    // Run the migration (which will fail to ALTER and then set VIRTUAL)
    const { runLockoutMigration } = require('./migrations/addLockoutColumns');
    await runLockoutMigration(sequelize);

    console.log('\n=== AFTER migration ===');
    console.log('User attributes:', Object.keys(UserModel.rawAttributes).join(', '));
    const lockoutCols = ['is_active', 'failed_login_attempts', 'locked_until'];
    for (const col of lockoutCols) {
        const attr = UserModel.rawAttributes[col];
        console.log(`  ${col}: type=${attr?.type?.constructor?.name || attr?.type}, virtual=${attr?.type?.constructor?.name === 'VIRTUAL'}`);
    }

    // Test a simple findAll to make sure no SQL error
    console.log('\n=== Testing User.findAll ===');
    try {
        const { count } = await UserModel.findAndCountAll({ limit: 1 });
        console.log('✅ findAndCountAll succeeded. Total users:', count);
    } catch (e) {
        console.error('❌ findAndCountAll failed:', e.message, e.parent?.sqlMessage);
    }

    // Test findOne (like login)
    try {
        const u = await UserModel.findOne({ where: { role: 'admin' } });
        console.log('✅ findOne succeeded. User:', u?.email);
        const keys = u ? Object.keys(u.dataValues) : [];
        console.log('   Columns returned:', keys.join(', '));
    } catch (e) {
        console.error('❌ findOne failed:', e.message, e.parent?.sqlMessage);
    }

    await sequelize.close();
}

test().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
