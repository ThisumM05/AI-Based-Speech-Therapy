/**
 * AI Models Registry
 * Tracks AI/ML models, their versions, and training status
 */

const { DataTypes, Model } = require('sequelize');

class AIModel extends Model {
    // Model methods for AI model management
}

module.exports = (sequelize) => {
    AIModel.init({
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        model_name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
            comment: 'Descriptive name of the AI model'
        },
        model_type: {
            type: DataTypes.ENUM(
                'speech_recognition',
                'facial_expression_analysis',
                'lip_reading',
                'articulation_classifier',
                'phoneme_detector',
                'emotion_classifier',
                'progress_predictor'
            ),
            allowNull: false
        },
        version: {
            type: DataTypes.STRING(50),
            allowNull: false,
            comment: 'Model version (e.g., 1.0.0, 2.1.3)'
        },
        framework: {
            type: DataTypes.ENUM(
                'tensorflow',
                'pytorch',
                'opencv',
                'scikit_learn',
                'custom'
            ),
            allowNull: false
        },
        model_file_path: {
            type: DataTypes.STRING(500),
            allowNull: true,
            comment: 'Path to stored model file (encrypted)'
        },
        model_size_mb: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
            comment: 'Size of model file in megabytes'
        },
        architecture: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Model architecture details (layers, parameters, etc.)'
        },
        training_data_count: {
            type: DataTypes.INTEGER,
            allowNull: true,
            comment: 'Number of training samples used'
        },
        validation_accuracy: {
            type: DataTypes.DECIMAL(5, 4),  // 0.0000 to 1.0000
            allowNull: true,
            comment: 'Validation accuracy of the model'
        },
        training_parameters: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Hyperparameters used for training'
        },
        performance_metrics: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: 'Detailed performance metrics (precision, recall, F1, etc.)'
        },
        deployment_status: {
            type: DataTypes.ENUM(
                'development',
                'testing',
                'staging',
                'production',
                'deprecated'
            ),
            allowNull: false,
            defaultValue: 'development'
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
            comment: 'Whether model is currently active for use'
        },
        trained_by: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: 'User',
                key: 'id'
            },
            comment: 'User who trained/uploaded the model'
        },
        last_retrain_date: {
            type: DataTypes.DATE,
            allowNull: true,
            comment: 'Date when model was last retrained'
        },
        next_retrain_date: {
            type: DataTypes.DATE,
            allowNull: true,
            comment: 'Scheduled date for next retraining'
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Detailed description of model purpose and capabilities'
        },
        release_notes: {
            type: DataTypes.TEXT,
            allowNull: true,
            comment: 'Release notes for this model version'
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
        modelName: 'AIModel',
        tableName: 'ai_models',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                fields: ['model_name']
            },
            {
                fields: ['model_type']
            },
            {
                fields: ['version']
            },
            {
                fields: ['deployment_status']
            },
            {
                fields: ['is_active']
            },
            {
                unique: true,
                fields: ['model_name', 'version']
            }
        ]
    });

    // Define associations
    AIModel.associate = function (models) {
        // AIModel belongs to User (trained by)
        AIModel.belongsTo(models.User, {
            foreignKey: 'trained_by',
            as: 'Trainer',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };

    return AIModel;
};