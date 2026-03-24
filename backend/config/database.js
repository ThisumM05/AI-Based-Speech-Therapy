const { Sequelize } = require('sequelize');
require('dotenv').config();

/**
 * Database Configuration
 * Establishes connection to MariaDB using Sequelize
 */

// Database connection configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    database: process.env.DB_NAME || 'secure_speech_therapy',
    username: process.env.DB_USER || 'speech_user',
    password: process.env.DB_PASSWORD,
    // Respect DB_DIALECT for MySQL / MariaDB compatibility. Defaults to 'mariadb'.
    dialect: process.env.DB_DIALECT || 'mariadb',

    // Connection pool configuration for production
    pool: {
        max: parseInt(process.env.DB_POOL_MAX) || 10,    // Maximum connections in pool
        min: parseInt(process.env.DB_POOL_MIN) || 0,     // Minimum connections in pool
        acquire: parseInt(process.env.DB_POOL_ACQUIRE) || 30000,  // Maximum time to get connection (ms)
        idle: parseInt(process.env.DB_POOL_IDLE) || 10000,        // Maximum time connection can be idle (ms)
    },

    // Additional MariaDB specific options
    dialectOptions: {
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci',
        timezone: process.env.DB_TIMEZONE || '+00:00',
        // Increase packet size for facial image storage (LONGBLOB support)
        maxAllowedPacket: parseInt(process.env.DB_MAX_PACKET_SIZE) || 67108864, // 64MB default
        // SSL configuration for production
        ssl: process.env.NODE_ENV === 'production' && process.env.DB_SSL === 'true' ? {
            rejectUnauthorized: false
        } : false
    },

    // Logging configuration
    logging: process.env.NODE_ENV === 'development' ? console.log : false,

    // Query options
    define: {
        charset: 'utf8mb4',
        collate: 'utf8mb4_unicode_ci',
        underscored: true,        // Use snake_case for auto-generated attributes
        freezeTableName: true,    // Don't pluralize table names
        timestamps: true,         // Add createdAt and updatedAt automatically
    },

    // Additional options
    sync: {
        force: false,    // Never drop tables in production
        alter: process.env.NODE_ENV === 'development',  // Auto-alter tables only in development
    }
};

// Validate required environment variables
const requiredEnvVars = ['DB_PASSWORD'];
const missingEnvVars = requiredEnvVars.filter(envVar => !process.env[envVar]);

if (missingEnvVars.length > 0) {
    throw new Error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
}

// Create Sequelize instance
const sequelize = new Sequelize(
    dbConfig.database,
    dbConfig.username,
    dbConfig.password,
    dbConfig
);

/**
 * Test database connection with retry mechanism
 * @returns {Promise<boolean>} True if connection successful
 */
async function testConnection() {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
        try {
            await sequelize.authenticate();
            console.log('✅ Database connection has been established successfully.');
            return true;
        } catch (error) {
            attempt++;
            console.error(`❌ Database connection attempt ${attempt}/${maxRetries} failed:`, error.message);

            if (attempt < maxRetries) {
                console.log(`⏳ Retrying database connection in 2 seconds...`);
                await new Promise(resolve => setTimeout(resolve, 2000));
            } else {
                console.error('💀 All database connection attempts failed');
                throw error;
            }
        }
    }

    // Test query with proper options to avoid meta property issues
    try {
        const [results] = await sequelize.query('SELECT 1 as test', { type: sequelize.QueryTypes.SELECT });
        console.log('✅ Database permissions verified.');
    } catch (queryError) {
        // If the query fails but authentication succeeded, connection is still good
        console.log('⚠️  Basic connection OK, but test query had issues (this is not critical)');
    }

    return true;
}

/**
 * Initialize database connection and models
 * @returns {Promise<Object>} Initialized models object
 */
async function initializeDatabase() {
    try {
        // Test connection first
        const isConnected = await testConnection();
        if (!isConnected) {
            throw new Error('Failed to establish database connection');
        }

        // Initialize models
        const { initModels } = require('../models');
        const models = initModels(sequelize);

        console.log('✅ Database models initialized successfully');
        return models;

    } catch (error) {
        console.error('❌ Database initialization failed:', error.message);
        throw error;
    }
}

/**
 * Gracefully close database connection
 * @returns {Promise<void>}
 */
async function closeConnection() {
    try {
        await sequelize.close();
        console.log('✅ Database connection closed successfully');
    } catch (error) {
        console.error('❌ Error closing database connection:', error);
        throw error;
    }
}

/**
 * Check if database connection is healthy
 * @returns {Promise<boolean>}
 */
async function healthCheck() {
    try {
        await sequelize.authenticate();
        return true;
    } catch (error) {
        return false;
    }
}

/**
 * Utility function for processing facial images
 * @param {string} base64Image - Base64 encoded image
 * @returns {Buffer|null} - Buffer for database storage or null if invalid
 */
function processFacialImage(base64Image) {
    try {
        if (!base64Image || typeof base64Image !== 'string') {
            return null;
        }

        // Remove data:image prefix if present
        const cleanBase64 = base64Image.replace(/^data:image\/\w+;base64,/, '');

        // Validate base64 format
        if (!cleanBase64.match(/^[A-Za-z0-9+/]+={0,2}$/)) {
            return null;
        }

        // Convert to buffer for database storage
        const buffer = Buffer.from(cleanBase64, 'base64');

        // Basic size validation (max 10MB for facial images)
        const maxSize = 10 * 1024 * 1024; // 10MB
        if (buffer.length > maxSize) {
            throw new Error('Facial image too large (max 10MB allowed)');
        }

        return buffer;
    } catch (error) {
        console.error('Error processing facial image:', error.message);
        return null;
    }
}

// Export sequelize instance and utility functions
module.exports = {
    sequelize,
    initializeDatabase,
    testConnection,
    closeConnection,
    healthCheck,
    processFacialImage,  // New utility for facial image handling
    dbConfig: {
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database,
        username: dbConfig.username,
        // Don't expose password
    }
};