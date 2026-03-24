/**
 * Migration: Add username and facial_image columns to users table
 * 
 * This migration supports the new authentication flow:
 * - Login with username and password
 * - Optional facial image storage for future biometric features
 * 
 * Run manually: node migrations/addUsernameAndFacialImage.js
 * Or include in app startup migrations
 */

'use strict';

module.exports = {
    /**
     * Add username and facial_image columns
     */
    up: async (queryInterface, Sequelize) => {
        const tableDesc = await queryInterface.describeTable('users');

        // Add username column if it doesn't exist
        if (!tableDesc.username) {
            await queryInterface.addColumn('users', 'username', {
                type: Sequelize.STRING(100),
                allowNull: true,  // Initially nullable for existing users
                unique: true,
                comment: 'Unique username for authentication'
            });
            console.log('✅ Migration: added column users.username');

            // Create index for username lookups
            await queryInterface.addIndex('users', ['username'], {
                name: 'idx_username',
                unique: true
            });
            console.log('✅ Migration: added unique index on users.username');
        }

        // Add facial_image column if it doesn't exist
        if (!tableDesc.facial_image) {
            await queryInterface.addColumn('users', 'facial_image', {
                type: Sequelize.BLOB('long'),  // LONGBLOB for binary image storage
                allowNull: true,
                comment: 'Base64 encoded or binary facial image for biometric authentication'
            });
            console.log('✅ Migration: added column users.facial_image');
        }

        console.log('✅ Migration completed: username and facial_image columns added');
    },

    /**
     * Remove username and facial_image columns (rollback)
     */
    down: async (queryInterface, Sequelize) => {
        const tableDesc = await queryInterface.describeTable('users');

        // Remove username index and column
        if (tableDesc.username) {
            try {
                await queryInterface.removeIndex('users', 'idx_username');
                console.log('✅ Rollback: removed index idx_username');
            } catch (e) {
                console.log('⚠️  Index idx_username not found, skipping');
            }

            await queryInterface.removeColumn('users', 'username');
            console.log('✅ Rollback: removed column users.username');
        }

        // Remove facial_image column
        if (tableDesc.facial_image) {
            await queryInterface.removeColumn('users', 'facial_image');
            console.log('✅ Rollback: removed column users.facial_image');
        }

        console.log('✅ Rollback completed: username and facial_image columns removed');
    }
};

/**
 * Standalone execution (optional)
 * Run: node migrations/addUsernameAndFacialImage.js
 */
if (require.main === module) {
    (async () => {
        const { sequelize } = require('../models');
        const migration = module.exports;

        try {
            console.log('🚀 Running migration: addUsernameAndFacialImage...\n');
            await migration.up(sequelize.getQueryInterface(), require('sequelize'));
            console.log('\n✅ Migration completed successfully');
            process.exit(0);
        } catch (error) {
            console.error('\n❌ Migration failed:', error.message);
            console.error(error);
            process.exit(1);
        }
    })();
}
