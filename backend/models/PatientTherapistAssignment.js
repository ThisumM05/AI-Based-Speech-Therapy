const { DataTypes } = require('sequelize');

/**
 * PatientTherapistAssignment Model
 * Manages which therapists are assigned to which patients
 * Implements access control for therapist-patient relationships
 */
module.exports = (sequelize) => {
    const PatientTherapistAssignment = sequelize.define('PatientTherapistAssignment', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        patient_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            },
            validate: {
                isInt: {
                    msg: 'Patient ID must be an integer'
                }
            }
        },
        therapist_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'users',
                key: 'id'
            },
            validate: {
                isInt: {
                    msg: 'Therapist ID must be an integer'
                }
            }
        },
        assigned_by: {
            type: DataTypes.INTEGER,
            allowNull: true, // Admin who made the assignment
            references: {
                model: 'users',
                key: 'id'
            },
            validate: {
                isInt: {
                    msg: 'Assigned by must be an integer'
                }
            }
        },
        assigned_at: {
            type: DataTypes.DATE,
            allowNull: false,
            defaultValue: DataTypes.NOW,
        },
        notes: {
            type: DataTypes.TEXT,
            allowNull: true,
            validate: {
                len: {
                    args: [0, 1000],
                    msg: 'Notes must not exceed 1000 characters'
                }
            }
        }
    }, {
        tableName: 'patient_therapist_assignments',
        timestamps: false,
        indexes: [
            {
                name: 'idx_patient_therapist',
                fields: ['patient_id', 'therapist_id'],
                unique: true // One assignment per patient-therapist pair
            },
            {
                name: 'idx_patient',
                fields: ['patient_id']
            },
            {
                name: 'idx_therapist',
                fields: ['therapist_id']
            },
            {
                name: 'idx_assigned_at',
                fields: ['assigned_at']
            }
        ]
    });

    // Define associations
    PatientTherapistAssignment.associate = function (models) {
        // Assignment belongs to Patient (User with role='patient')
        PatientTherapistAssignment.belongsTo(models.User, {
            as: 'patient',
            foreignKey: 'patient_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // Assignment belongs to Therapist (User with role='therapist')
        PatientTherapistAssignment.belongsTo(models.User, {
            as: 'therapist',
            foreignKey: 'therapist_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // Assignment belongs to Admin who assigned
        PatientTherapistAssignment.belongsTo(models.User, {
            as: 'assignedBy',
            foreignKey: 'assigned_by',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return PatientTherapistAssignment;
};
