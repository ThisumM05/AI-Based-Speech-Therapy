/**
 * Migration: Add account-lockout columns to the users table
 * Runs on every server start.
 *  - If speech_user has ALTER privilege (root has granted it): adds the columns.
 *  - If ALTER is denied: falls back gracefully by removing the fields from the
 *    Sequelize User model in memory, so every SELECT that uses User.findOne /
 *    findAll still works without those columns.
 *
 * Permanent fix: run  node migrate-lockout.js  (prompts for MariaDB root password)
 */

const LOCKOUT_COLS = ['is_active', 'failed_login_attempts', 'locked_until'];

async function runLockoutMigration(sequelize) {
    const qi = sequelize.getQueryInterface();
    const { DataTypes } = require('sequelize');

    let tableDesc;
    try {
        tableDesc = await qi.describeTable('users');
    } catch (_) {
        // Can't describe — skip silently
        return;
    }

    // Build list of columns that still need to be added
    const missing = LOCKOUT_COLS.filter(col => !tableDesc[col]);

    if (missing.length === 0) return; // All columns present — nothing to do

    // Try to add each missing column via ALTER TABLE
    const colDefs = {
        is_active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
        failed_login_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
        locked_until: { type: DataTypes.DATE, allowNull: true, defaultValue: null },
    };

    let alterFailed = false;
    for (const col of missing) {
        try {
            await qi.addColumn('users', col, colDefs[col]);
            console.log(`✅ Migration: added column users.${col}`);
        } catch (e) {
            // ALTER denied or duplicate — note failure but keep going
            if (e.parent && (e.parent.errno === 1142 || e.parent.errno === 1060)) {
                alterFailed = true;
            } else {
                throw e; // unexpected error — surface it
            }
        }
    }

    if (alterFailed) {
        // Columns missing and ALTER denied — set those fields to VIRTUAL in the
        // Sequelize model so they are never included in generated SQL queries.
        const { DataTypes } = require('sequelize');
        const UserModel = sequelize.models.User;
        if (UserModel) {
            for (const col of LOCKOUT_COLS) {
                if (!tableDesc[col]) {
                    UserModel.rawAttributes[col] = {
                        type: DataTypes.VIRTUAL,
                        fieldName: col,
                        field: col,
                        _modelAttribute: true,
                    };
                }
            }
            // Rebuild Sequelize's internal attribute maps
            UserModel.refreshAttributes();
            console.log('⚠️  Lockout columns absent — set to VIRTUAL in Sequelize model.');
            console.log('   Run  node migrate-lockout.js  (with MariaDB root password) to enable lockout.\n');
        }
    }
}

module.exports = { runLockoutMigration };

