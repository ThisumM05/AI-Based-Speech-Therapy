const { DataTypes } = require('sequelize');

/**
 * TherapySession Model
 * Stores therapy session data and AI scores
 */
module.exports = (sequelize) => {
    const TherapySession = sequelize.define('TherapySession', {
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
        ai_score: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true
        },
        therapist_notes: {
            type: DataTypes.TEXT,
            allowNull: true,
            validate: {
                len: {
                    args: [0, 65535],
                    msg: 'Therapist notes are too long'
                }
            }
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        }
    }, {
        tableName: 'therapy_sessions',
        timestamps: false,
        indexes: [
            {
                name: 'idx_session_user_id',
                fields: ['user_id']
            },
            {
                name: 'idx_session_created_at',
                fields: ['created_at']
            },
            {
                name: 'idx_ai_score',
                fields: ['ai_score']
            }
        ]
    });

    // Define associations
    TherapySession.associate = function (models) {
        // TherapySession belongs to User
        TherapySession.belongsTo(models.User, {
            foreignKey: 'user_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
    };

    return TherapySession;
};