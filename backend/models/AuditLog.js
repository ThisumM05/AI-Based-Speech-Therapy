const { DataTypes } = require('sequelize');

/**
 * AuditLog Model
 * Stores audit trail for user actions and system events
 */
module.exports = (sequelize) => {
    const AuditLog = sequelize.define('AuditLog', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: true, // Can be null for system actions
            references: {
                model: 'users',
                key: 'id'
            },
            validate: {
                isInt: {
                    msg: 'User ID must be an integer'
                }
            }
        },
        action: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: 'Action description cannot be empty'
                },
                len: {
                    args: [1, 255],
                    msg: 'Action description must be between 1 and 255 characters'
                }
            }
        },
        ip_address: {
            type: DataTypes.STRING(45), // IPv6 compatible
            allowNull: true,
            validate: {
                isValidIP(value) {
                    if (value !== null && value !== undefined) {
                        const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
                        const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::1$|^::$/;

                        if (!ipv4Regex.test(value) && !ipv6Regex.test(value)) {
                            throw new Error('Invalid IP address format');
                        }
                    }
                }
            }
        },
        details: {
            type: DataTypes.JSON,
            allowNull: true,
            validate: {
                isValidDetails(value) {
                    if (value !== null && typeof value !== 'object') {
                        throw new Error('Details must be a valid JSON object');
                    }
                }
            }
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        }
    }, {
        tableName: 'audit_logs',
        timestamps: false, // We use created_at instead
        indexes: [
            {
                name: 'idx_audit_user_id',
                fields: ['user_id']
            },
            {
                name: 'idx_audit_action',
                fields: ['action']
            },
            {
                name: 'idx_audit_created_at',
                fields: ['created_at']
            },
            {
                name: 'idx_audit_ip',
                fields: ['ip_address']
            }
        ]
    });

    // Define associations
    AuditLog.associate = function (models) {
        // AuditLog belongs to User (nullable)
        AuditLog.belongsTo(models.User, {
            as: 'user',
            foreignKey: 'user_id',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return AuditLog;
};