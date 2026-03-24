const { Sequelize } = require('sequelize');
const path = require('path');
const fs = require('fs');
const config = require('../config');

/**
 * Models Index
 * Initializes all Sequelize models and sets up their associations
 */

// Initialize models object
const models = {};
let sequelize = null;

/**
 * Create Sequelize instance with configuration
 * @returns {Sequelize} Configured Sequelize instance
 */
function createSequelizeInstance() {
    // Respect DB_DIALECT env var so MySQL (mysql2) and MariaDB are both supported.
    // Set DB_DIALECT=mysql2 in .env when connecting to a plain MySQL server.
    const dialect = process.env.DB_DIALECT || 'mariadb';

    const sequelizeOptions = {
        host: config.database.host,
        port: config.database.port,
        dialect,
        pool: config.database.pool,
        timezone: config.database.timezone,
        logging: config.isDevelopment() ? console.log : false,
        dialectOptions: {
            ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
            charset: 'utf8mb4',
            collate: 'utf8mb4_unicode_ci',
        },
        define: {
            timestamps: true,
            underscored: true,
            paranoid: false, // Set to true if you want soft deletes
        },
    };

    return new Sequelize(
        config.database.name,
        config.database.user,
        config.database.password,
        sequelizeOptions
    );
}

/**
 * Initialize Sequelize models
 * @param {Sequelize} sequelizeInstance - Sequelize instance
 * @returns {Object} Models object with all initialized models
 */
function initModels(sequelizeInstance) {
    if (!sequelizeInstance) {
        sequelizeInstance = createSequelizeInstance();
    }

    sequelize = sequelizeInstance;

    // Clear existing models
    Object.keys(models).forEach(key => delete models[key]);

    // Read all model files in the current directory
    fs.readdirSync(__dirname)
        .filter(file => {
            // Include only .js files except index.js
            return (file.indexOf('.') !== 0) &&
                (file !== 'index.js') &&
                (file.slice(-3) === '.js');
        })
        .forEach(file => {
            // Import each model
            const model = require(path.join(__dirname, file))(sequelizeInstance);
            models[model.name] = model;
        });

    // Set up model associations
    Object.keys(models).forEach(modelName => {
        if (models[modelName].associate) {
            models[modelName].associate(models);
        }
    });

    // Add sequelize instance and Sequelize class to models
    models.sequelize = sequelizeInstance;
    models.Sequelize = Sequelize;

    return models;
}

// Initialize models immediately
try {
    initModels();
    console.log('✅ Sequelize models initialized successfully');
} catch (error) {
    console.error('❌ Error initializing Sequelize models:', error.message);
}

/**
 * Sync all models with the database
 * @param {boolean} force - If true, drop existing tables before creating
 * @param {boolean} alter - If true, alter tables to match model definitions
 * @returns {Promise} Promise that resolves when sync is complete
 */
async function syncModels(force = false, alter = false) {
    try {
        if (!models.sequelize) {
            throw new Error('Sequelize instance not initialized');
        }

        await models.sequelize.sync({ force, alter });
        console.log('✅ Database models synchronized successfully');
        return true;
    } catch (error) {
        console.error('❌ Error synchronizing database models:', error);
        throw error;
    }
}

/**
 * Test database connection and authenticate
 * @returns {Promise<boolean>} Promise that resolves to true if connection successful
 */
async function testConnection() {
    try {
        if (!models.sequelize) {
            throw new Error('Sequelize instance not initialized');
        }

        await models.sequelize.authenticate();
        console.log('✅ Database connection established successfully');
        return true;
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error);
        return false;
    }
}

/**
 * Close database connection
 * @returns {Promise} Promise that resolves when connection is closed
 */
async function closeConnection() {
    try {
        if (models.sequelize) {
            await models.sequelize.close();
            console.log('✅ Database connection closed successfully');
        }
    } catch (error) {
        console.error('❌ Error closing database connection:', error);
        throw error;
    }
}

module.exports = {
    initModels,
    syncModels,
    testConnection,
    closeConnection,
    models
};

/**
 * Sync all models with the database
 * @param {boolean} force - If true, drop existing tables before creating
 * @param {boolean} alter - If true, alter tables to match model definitions
 * @returns {Promise} Promise that resolves when sync is complete
 */
async function syncModels(force = false, alter = false) {
    try {
        await models.sequelize.sync({ force, alter });
        console.log('✅ Database models synchronized successfully');
        return true;
    } catch (error) {
        console.error('❌ Error synchronizing database models:', error);
        throw error;
    }
}

/**
 * Test database connection and authenticate
 * @returns {Promise<boolean>} Promise that resolves to true if connection successful
 */
async function testConnection() {
    try {
        await models.sequelize.authenticate();
        console.log('✅ Database connection established successfully');
        return true;
    } catch (error) {
        console.error('❌ Unable to connect to the database:', error);
        return false;
    }
}

/**
 * Close database connection
 * @returns {Promise} Promise that resolves when connection is closed
 */
async function closeConnection() {
    try {
        await models.sequelize.close();
        console.log('✅ Database connection closed successfully');
    } catch (error) {
        console.error('❌ Error closing database connection:', error);
        throw error;
    }
}

module.exports = {
    initModels,
    syncModels,
    testConnection,
    closeConnection,
    models
};