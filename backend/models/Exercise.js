const { DataTypes } = require('sequelize');

/**
 * Exercise Model
 * Stores both built-in and therapist-created speech therapy exercises
 */
module.exports = (sequelize) => {
    const Exercise = sequelize.define('Exercise', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                notEmpty: { msg: 'Exercise name cannot be empty' },
                len: { args: [2, 255], msg: 'Name must be between 2 and 255 characters' },
            },
        },
        category: {
            type: DataTypes.ENUM('Articulation', 'Fluency', 'Voice', 'Language'),
            allowNull: false,
            defaultValue: 'Articulation',
        },
        difficulty: {
            type: DataTypes.ENUM('Beginner', 'Intermediate', 'Advanced'),
            allowNull: false,
            defaultValue: 'Beginner',
        },
        duration_minutes: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 10,
            validate: { min: 1, max: 120 },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        instructions: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        goals: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
        target_score_min: {
            type: DataTypes.INTEGER,
            allowNull: false,
            defaultValue: 65,
            validate: { min: 0, max: 100 },
        },
        tags: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        // built_in = seeded by system, cannot be deleted by therapists
        built_in: {
            type: DataTypes.BOOLEAN,
            allowNull: false,
            defaultValue: false,
        },
        // NULL = built-in; therapist user ID = custom
        created_by: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: { model: 'users', key: 'id' },
        },
    }, {
        tableName: 'exercises',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
    });

    Exercise.associate = function (models) {
        Exercise.belongsTo(models.User, { as: 'Creator', foreignKey: 'created_by' });
    };

    return Exercise;
};
