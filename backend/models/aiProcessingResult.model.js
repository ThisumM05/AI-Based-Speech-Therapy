/**
 * AI Processing Results Model
 * Stores AI analysis feedback and recommendations without storing raw data
 */

const { DataTypes, Model } = require('sequelize');

class AIProcessingResult extends Model {
    // Model methods for processing results
}

module.exports = (sequelize) => {
    AIProcessingResult.init({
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
        processing_type: {
            type: DataTypes.ENUM(
                'speech_analysis',
                'facial_analysis',
                'lip_reading',
                'articulation_assessment',
                'phoneme_accuracy',
                'emotion_detection',
                'progress_evaluation'
            ),
            allowNull: false
        },
        confidence_score: {
            type: DataTypes.DECIMAL(3, 2),  // 0.00 to 1.00
            allowNull: false,
            validate: {
                min: 0.0,
                max: 1.0
            },
            comment: 'AI model confidence in the analysis'
        },
        analysis_results: {
            type: DataTypes.JSON,
            allowNull: false,
            comment: 'Structured analysis results (scores, detected issues, improvements)'
        },
        feedback_message: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Human-readable feedback for patient'
        },
        recommendations: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Specific exercise recommendations based on analysis'
        },
        detected_issues: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Speech/facial issues detected by AI'
        },
        improvement_areas: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Areas identified for improvement'
        },
        processing_duration_ms: {
            type: DataTypes.INTEGER,
            allowNull: true,
            comment: 'Time taken for AI processing in milliseconds'
        },
        model_version: {
            type: DataTypes.STRING(100),
            allowNull: false,
            comment: 'Version of AI model used for processing'
        },
        processing_metadata: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Technical processing details (RAM usage, CPU time, etc.)'
        },
        reviewed_by_therapist: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
            comment: 'Whether results have been reviewed by therapist'
        },
        therapist_notes: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Additional notes from reviewing therapist'
        },
        therapist_id: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'User',
                key: 'id'
            },
            comment: 'Therapist who reviewed the results'
        },
        review_date: {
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
        modelName: 'AIProcessingResult',
        tableName: 'ai_processing_results',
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
                fields: ['processing_type']
            },
            {
                fields: ['confidence_score']
            },
            {
                fields: ['reviewed_by_therapist']
            },
            {
                fields: ['created_at']
            }
        ]
    });

    // Define associations
    AIProcessingResult.associate = function (models) {
        // AIProcessingResult belongs to BiometricData
        AIProcessingResult.belongsTo(models.BiometricData, {
            foreignKey: 'biometric_data_id',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // AIProcessingResult belongs to User
        AIProcessingResult.belongsTo(models.User, {
            foreignKey: 'user_id',
            as: 'User',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });

        // AIProcessingResult belongs to Session
        AIProcessingResult.belongsTo(models.TherapySession, {
            foreignKey: 'session_id',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return AIProcessingResult;
};