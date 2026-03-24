/**
 * Migration: Add target_phrase column to biometric_data
 * This stores what the patient was asked to say so Whisper can compare it.
 */
const { sequelize } = require('../models');
const { DataTypes } = require('sequelize');

async function up() {
    const qi = sequelize.getQueryInterface();
    try {
        await qi.addColumn('biometric_data', 'target_phrase', {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'The phrase/sentence the patient was asked to say during recording'
        });
        console.log('✅ Migration: added target_phrase column to biometric_data');
    } catch (e) {
        if (
            e.original?.code === 'ER_DUP_FIELDNAME' ||
            (e.message || '').includes('already exists') ||
            (e.message || '').includes('Duplicate column')
        ) {
            console.log('ℹ️  target_phrase column already exists — skipping');
        } else {
            throw e;
        }
    }
}

module.exports = { up };

if (require.main === module) {
    up()
        .then(() => { console.log('Done.'); process.exit(0); })
        .catch(e => { console.error('Migration failed:', e.message); process.exit(1); });
}
