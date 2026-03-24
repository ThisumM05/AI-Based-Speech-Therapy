require('dotenv').config();

/**
 * Application Configuration
 * Centralized configuration management with validation
 */

/**
 * Validate required environment variables
 * @param {string[]} requiredVars - Array of required environment variable names
 * @throws {Error} If any required variables are missing
 */
function validateRequiredVars(requiredVars) {
    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    if (missingVars.length > 0) {
        throw new Error(`Missing required environment variables: ${missingVars.join(', ')}`);
    }
}

/**
 * Parse boolean environment variable
 * @param {string} value - Environment variable value
 * @param {boolean} defaultValue - Default value if not set
 * @returns {boolean}
 */
function parseBoolean(value, defaultValue = false) {
    if (value === undefined) return defaultValue;
    return value.toLowerCase() === 'true';
}

/**
 * Parse integer environment variable
 * @param {string} value - Environment variable value
 * @param {number} defaultValue - Default value if not set
 * @returns {number}
 */
function parseInt(value, defaultValue = 0) {
    if (value === undefined) return defaultValue;
    const parsed = Number.parseInt(value, 10);
    return isNaN(parsed) ? defaultValue : parsed;
}

// Validate critical environment variables
const requiredVars = ['DB_PASSWORD', 'JWT_SECRET', 'AES_SECRET_KEY'];
validateRequiredVars(requiredVars);

/**
 * Application Configuration Object
 */
const config = {
    // Server Configuration
    server: {
        port: parseInt(process.env.PORT, 3000),
        nodeEnv: process.env.NODE_ENV || 'development',
        trustProxy: parseBoolean(process.env.TRUST_PROXY),
    },

    // Database Configuration
    database: {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT, 3306),
        name: process.env.DB_NAME || 'secure_speech_therapy',
        user: process.env.DB_USER || 'speech_user',
        password: process.env.DB_PASSWORD,
        pool: {
            max: parseInt(process.env.DB_POOL_MAX, 10),
            min: parseInt(process.env.DB_POOL_MIN, 0),
            acquire: parseInt(process.env.DB_POOL_ACQUIRE, 30000),
            idle: parseInt(process.env.DB_POOL_IDLE, 10000),
        },
        timezone: process.env.DB_TIMEZONE || '+00:00',
        ssl: parseBoolean(process.env.DB_SSL),
    },

    // Security Configuration
    security: {
        jwtSecret: process.env.JWT_SECRET,
        aesSecretKey: process.env.AES_SECRET_KEY,
        sessionSecret: process.env.SESSION_SECRET,
        rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 900000), // 15 minutes
        rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX, 100),
    },

    // File Upload Configuration
    upload: {
        maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10485760), // 10MB
        maxVoiceSize: parseInt(process.env.MAX_VOICE_SIZE, 50) * 1024 * 1024, // 50MB in bytes
        maxFaceSize: parseInt(process.env.MAX_FACE_SIZE, 10) * 1024 * 1024, // 10MB in bytes
    },

    // CORS Configuration
    cors: {
        origins: process.env.CORS_ORIGINS
            ? process.env.CORS_ORIGINS.split(',').map(origin => origin.trim())
            : ['http://localhost:3000'],
    },

    // Logging Configuration
    logging: {
        level: process.env.LOG_LEVEL || 'info',
        format: process.env.LOG_FORMAT || 'combined',
    },

    // Health Check Configuration
    health: {
        enabled: parseBoolean(process.env.HEALTH_CHECK_ENABLED, true),
    },

    // Data Configuration
    data: {
        retentionDays: parseInt(process.env.DATA_RETENTION_DAYS, 365),
    },

    // AI Service Configuration (if applicable)
    ai: {
        serviceUrl: process.env.AI_SERVICE_URL,
        serviceKey: process.env.AI_SERVICE_KEY,
    },

    // Monitoring Configuration
    monitoring: {
        enabled: parseBoolean(process.env.MONITORING_ENABLED),
        url: process.env.MONITORING_URL,
    },

    // Helper methods
    isDevelopment: () => config.server.nodeEnv === 'development',
    isProduction: () => config.server.nodeEnv === 'production',
    isTest: () => config.server.nodeEnv === 'test',
};

/**
 * Validate configuration after loading
 */
function validateConfig() {
    // Validate JWT secret length
    if (config.security.jwtSecret.length < 32) {
        throw new Error('JWT_SECRET must be at least 32 characters long');
    }

    // Validate AES key length (must be exactly 32 bytes for AES-256)
    const aesKeyBuffer = Buffer.from(config.security.aesSecretKey, 'hex');
    if (aesKeyBuffer.length !== 32) {
        throw new Error('AES_SECRET_KEY must be exactly 32 bytes (64 hex characters)');
    }

    // Validate database password is not empty
    if (!config.database.password || config.database.password.trim() === '') {
        throw new Error('DB_PASSWORD cannot be empty');
    }

    // Validate port number
    if (config.server.port < 1 || config.server.port > 65535) {
        throw new Error('PORT must be between 1 and 65535');
    }
}

// Validate configuration on load
try {
    validateConfig();
    console.log('✅ Configuration validated successfully');
} catch (error) {
    console.error('❌ Configuration validation failed:', error.message);
    process.exit(1);
}

// Log configuration summary (without sensitive data)
if (config.isDevelopment()) {
    console.log('📋 Configuration Summary:');
    console.log(`  Environment: ${config.server.nodeEnv}`);
    console.log(`  Server Port: ${config.server.port}`);
    console.log(`  Database Host: ${config.database.host}:${config.database.port}`);
    console.log(`  Database Name: ${config.database.name}`);
    console.log(`  CORS Origins: ${config.cors.origins.join(', ')}`);
    console.log(`  Health Check: ${config.health.enabled ? 'enabled' : 'disabled'}`);
}

module.exports = config;