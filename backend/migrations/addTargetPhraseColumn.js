/**
 * Migration: Add target_phrase column to biometric_data
 *
 * Adds the target_phrase TEXT column that stores the phrase a patient was
 * asked to say during a voice recording.  Whisper reads this at processing
 * time to compute transcription accuracy.
 *
 * Usage:
 *   node backend/migrations/addTargetPhraseColumn.js
 *
 * Requires the DB user to have ALTER TABLE privilege.
 * If running as speech_user fails, execute the SQL below as root:
 *
 *   ALTER TABLE biometric_data
 *     ADD COLUMN IF NOT EXISTS target_phrase TEXT
 *     COMMENT 'Phrase the patient was asked to say — used by Whisper scoring'
 *     AFTER encrypted_face;
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
    process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        dialect: process.env.DB_DIALECT || 'mariadb',
        logging: false,
    }
);

(async () => {
    try {
        await sequelize.authenticate();

        const [columns] = await sequelize.query(
            `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = :db AND TABLE_NAME = 'biometric_data'
               AND COLUMN_NAME = 'target_phrase'`,
            { replacements: { db: process.env.DB_NAME }, type: Sequelize.QueryTypes.SELECT }
        );

        if (columns) {
            console.log('✅ target_phrase column already exists — nothing to do.');
        } else {
            await sequelize.query(
                `ALTER TABLE biometric_data
                 ADD COLUMN target_phrase TEXT
                 COMMENT 'Phrase the patient was asked to say — used by Whisper scoring'
                 AFTER encrypted_face`
            );
            console.log('✅ Migration complete: target_phrase column added to biometric_data.');
        }
    } catch (err) {
        if (err.message?.includes('ALTER command denied')) {
            console.error('❌ Permission denied.  Run this SQL manually as a privileged user:\n');
            console.error(
                `  ALTER TABLE biometric_data\n` +
                `    ADD COLUMN IF NOT EXISTS target_phrase TEXT\n` +
                `    COMMENT 'Phrase the patient was asked to say - used by Whisper scoring'\n` +
                `    AFTER encrypted_face;\n`
            );
        } else {
            console.error('❌ Migration failed:', err.message);
        }
        process.exit(1);
    } finally {
        await sequelize.close();
    }
})();
