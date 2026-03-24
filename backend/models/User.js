const { DataTypes } = require('sequelize');

/**
 * User Model
 * Represents system users (admin, therapist, patient)
 */
module.exports = (sequelize) => {
    const User = sequelize.define('User', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        full_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: 'Full name cannot be empty'
                },
                len: {
                    args: [2, 255],
                    msg: 'Full name must be between 2 and 255 characters'
                }
            }
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: {
                name: 'unique_email',
                msg: 'Email address already exists'
            },
            validate: {
                isEmail: {
                    msg: 'Please provide a valid email address'
                },
                notEmpty: {
                    msg: 'Email cannot be empty'
                }
            }
        },
        username: {
            type: DataTypes.STRING(100),
            allowNull: true,  // Nullable for backwards compatibility
            unique: {
                name: 'unique_username',
                msg: 'Username already exists'
            },
            validate: {
                len: {
                    args: [3, 100],
                    msg: 'Username must be between 3 and 100 characters'
                }
            },
            comment: 'Unique username for authentication'
        },
        password_hash: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: 'Password hash cannot be empty'
                }
            }
        },
        facial_image: {
            type: DataTypes.BLOB('long'),  // LONGBLOB for binary/base64 image storage
            allowNull: true,
            comment: 'Base64 encoded or binary facial image for biometric authentication'
        },
        role: {
            type: DataTypes.ENUM('admin', 'therapist', 'patient'),
            allowNull: false,
            defaultValue: 'patient',
            validate: {
                isIn: {
                    args: [['admin', 'therapist', 'patient']],
                    msg: 'Role must be admin, therapist, or patient'
                }
            }
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: true,
        },
        failed_login_attempts: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 0,
        },
        locked_until: {
            type: DataTypes.DATE,
            allowNull: true,
            defaultValue: null,
        },
        created_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        updated_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        }
    }, {
        tableName: 'users',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                name: 'idx_email',
                fields: ['email']
            },
            {
                name: 'idx_username',
                fields: ['username'],
                unique: true
            },
            {
                name: 'idx_role',
                fields: ['role']
            },
            {
                name: 'idx_created_at',
                fields: ['created_at']
            }
        ],
        hooks: {
            beforeUpdate: (user) => {
                user.updated_at = new Date();
            }
        }
    });

    // Define associations
    User.associate = function (models) {
        // User has many BiometricData records
        User.hasMany(models.BiometricData, {
            foreignKey: 'user_id',
            as: 'BiometricData',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // User has many TherapySessions
        User.hasMany(models.TherapySession, {
            foreignKey: 'user_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // User has many AuditLogs (nullable relationship)
        User.hasMany(models.AuditLog, {
            foreignKey: 'user_id',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });

        // User has many AIProcessingResults
        User.hasMany(models.AIProcessingResult, {
            foreignKey: 'user_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // User has many AITrainingData (created by)
        User.hasMany(models.AITrainingData, {
            foreignKey: 'created_by',
            as: 'CreatedTrainingData',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });

        // User has many AIModels (trained by)
        User.hasMany(models.AIModel, {
            foreignKey: 'trained_by',
            as: 'TrainedModels',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return User;
};