/**
 * AI Training Data Model
 * Stores metadata about training data and references to encrypted biometric files
 */

const { DataTypes, Model } = require('sequelize');

class AITrainingData extends Model {
    // Model methods for training data
}

module.exports = (sequelize) => {
    AITrainingData.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        session_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'TherapySession',
                key: 'id'
            },
            onDelete: 'CASCADE'
        },
        biometric_data_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: 'BiometricData',
                key: 'id'
            },
            onDelete: 'CASCADE'
        },
        training_type: {
            type: DataTypes.ENUM(
                'speech_recognition',
                'facial_expression',
                'lip_movement',
                'articulation',
                'phoneme_detection',
                'emotion_analysis'
            ),
            allowNull: false
        },
        data_category: {
            type: DataTypes.ENUM(
                'baseline_assessment',
                'progress_tracking',
                'exercise_completion',
                'improvement_validation',
                'therapy_outcome'
            ),
            allowNull: false
        },
        quality_score: {
            type: DataTypes.DECIMAL(3, 2),  // 0.00 to 1.00
            allowNull: true,
            validate: {
                min: 0.0,
                max: 1.0
            }
        },
        annotations: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Manual annotations from therapists (phoneme labels, facial landmarks, etc.)'
        },
        processing_metadata: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Technical metadata (duration, resolution, format, etc.)'
        },
        is_validated: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            comment: 'Whether data has been validated by therapist'
        },
        validated_by: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'User',
                key: 'id'
            },
            comment: 'Therapist who validated the training data'
        },
        validation_date: {
            type: DataTypes.DATE,
            allowNull: true
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        updated_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        }
    }, {
        sequelize,
        modelName: 'AITrainingData',
        tableName: 'ai_training_data',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                fields: ['session_id']
            },
            {
                fields: ['biometric_data_id']
            },
            {
                fields: ['training_type']
            },
            {
                fields: ['data_category']
            },
            {
                fields: ['is_validated']
            },
            {
                fields: ['created_at']
            }
        ]
    });

    // Define associations
    AITrainingData.associate = function (models) {
        // AITrainingData belongs to BiometricData
        AITrainingData.belongsTo(models.BiometricData, {
            foreignKey: 'biometric_data_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // AITrainingData belongs to User (creator)
        AITrainingData.belongsTo(models.User, {
            foreignKey: 'created_by',
            as: 'Creator',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return AITrainingData;
};