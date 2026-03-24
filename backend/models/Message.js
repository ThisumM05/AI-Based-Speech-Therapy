const { DataTypes } = require('sequelize');

/**
 * Message Model
 * Stores therapist ↔ patient messages including AI feedback and exercise notes
 */
module.exports = (sequelize) => {
    const Message = sequelize.define('Message', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        from_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
        },
        from_role: {
            type: DataTypes.ENUM('therapist', 'patient', 'system'),
            allowNull: false,
            defaultValue: 'therapist',
        },
        to_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: 'users', key: 'id' },
        },
        body: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: { msg: 'Message body cannot be empty' },
                len: { args: [1, 10000], msg: 'Message must be between 1 and 10000 characters' },
            },
        },
        // Type of message for UI rendering
        message_type: {
            type: DataTypes.ENUM('text', 'ai_feedback', 'exercise'),
            allowNull: false,
            defaultValue: 'text',
        },
        // Attached exercise (optional)
        exercise_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
        },
        exercise_name: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        // AI feedback attachment (optional)
        ai_session_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: 'therapy_sessions', key: 'id' },
        },
        ai_score: {
            type: DataTypes.DECIMAL(5, 2),
            allowNull: true,
        },
        ai_feedback_text: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        // Read status
        is_read: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
    }, {
        tableName: 'messages',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
    });

    Message.associate = function (models) {
        Message.belongsTo(models.User, { as: 'Sender', foreignKey: 'from_id' });
        Message.belongsTo(models.User, { as: 'Recipient', foreignKey: 'to_id' });
    };

    return Message;
};
