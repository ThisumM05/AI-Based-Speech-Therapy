const { DataTypes } = require('sequelize');

/**
 * BiometricData Model
 * Stores encrypted biometric data for users with enhanced security
 */
module.exports = (sequelize) => {
    const BiometricData = sequelize.define('BiometricData', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            },
            validate: {
                notNull: {
                    msg: 'User ID is required'
                },
                isInt: {
                    msg: 'User ID must be an integer'
                }
            }
        },
        encrypted_voice: {
            type: DataTypes.TEXT('long'),
            allowNull: true
        },
        encrypted_face: {
            type: DataTypes.TEXT('long'),
            allowNull: true
        },
        target_phrase: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'The phrase/sentence the patient was asked to say — used by Whisper scoring'
        },
        encryption_metadata: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Metadata about encryption (algorithm, key version, etc.)'
        },
        uploaded_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW,
            allowNull: false
        }
    }, {
        tableName: 'biometric_data',
        timestamps: false, // Using uploaded_at instead
        indexes: [
            {
                fields: ['user_id']
            },
            {
                fields: ['uploaded_at']
            }
        ]
    });

    return BiometricData;
};
