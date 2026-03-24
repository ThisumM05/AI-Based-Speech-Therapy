/**
 * Secure Speech Therapy Backend Server
 * Production-ready Express.js server with security middleware
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Configuration
const config = require('./config');
const { initializeDatabase, closeConnection, healthCheck } = require('./config/database');
const { securityLog } = require('./middleware/securityLogger');

// Initialize Express app
const app = express();

/**
 * Security Middleware
 */
// Helmet for security headers
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
        },
    },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    }
}));

// CORS configuration
app.use(cors({
    origin: config.cors.origins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Trust proxy if configured (for production behind reverse proxy)
if (config.server.trustProxy) {
    app.set('trust proxy', 1);
}

/**
 * Body Parser Middleware
 */
app.use(express.json({
    limit: config.upload.maxFileSize,
    strict: true
}));
app.use(express.urlencoded({
    extended: true,
    limit: config.upload.maxFileSize
}));

/**
 * Audit Logging Middleware
 */
const { auditRequestMiddleware, suspiciousActivityDetection } = require('./middleware/auditLogger');

// Add audit logging and security monitoring
app.use(auditRequestMiddleware);
app.use(suspiciousActivityDetection);

/**
 * Request Logging Middleware (Development)
 */
if (config.isDevelopment()) {
    app.use((req, res, next) => {
        console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
        next();
    });
}

/**
 * Health Check Route
 */
if (config.health.enabled) {
    app.get('/api/health', async (req, res) => {
        try {
            // Check database connection
            const dbHealthy = await healthCheck();

            const healthStatus = {
                status: 'ok',
                timestamp: new Date().toISOString(),
                environment: config.server.nodeEnv,
                version: require('./package.json').version,
                uptime: process.uptime(),
                database: dbHealthy ? 'connected' : 'disconnected',
                memory: {
                    used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
                    total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
                }
            };

            // Return 503 if database is not connected
            const statusCode = dbHealthy ? 200 : 503;
            res.status(statusCode).json(healthStatus);

        } catch (error) {
            res.status(503).json({
                status: 'error',
                timestamp: new Date().toISOString(),
                error: error.message
            });
        }
    });
}

/**
 * API Routes
 * Mount versioned API routes
 */
// Mount all API routes
app.use('/api', require('./routes/api'));

/**
 * Root Route
 */
app.get('/', (req, res) => {
    res.json({
        message: 'Secure Speech Therapy Backend API',
        version: require('./package.json').version,
        environment: config.server.nodeEnv,
        apiVersion: 'v1',
        healthCheck: config.health.enabled ? '/api/health' : 'disabled',
        documentation: '/api/v1/docs'
    });
});

/**
 * 404 Handler - Route not found
 */
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Route not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
        statusCode: 404,
        timestamp: new Date().toISOString()
    });
});

/**
 * Global Error Handler
 */
app.use((err, req, res, next) => {
    // Log error details
    console.error('❌ Error occurred:');
    console.error(`  URL: ${req.method} ${req.originalUrl}`);
    console.error(`  IP: ${req.ip}`);
    console.error(`  User-Agent: ${req.get('User-Agent')}`);
    console.error(`  Error: ${err.message}`);

    if (config.isDevelopment()) {
        console.error(`  Stack: ${err.stack}`);
    }

    // Determine error status code
    let statusCode = err.statusCode || err.status || 500;

    // Handle specific error types
    if (err.name === 'ValidationError') {
        statusCode = 400;
    } else if (err.name === 'SequelizeValidationError') {
        statusCode = 400;
    } else if (err.name === 'SequelizeUniqueConstraintError') {
        statusCode = 409;
    } else if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
    } else if (err.name === 'TokenExpiredError') {
        statusCode = 401;
    }

    // Create error response
    const errorResponse = {
        error: err.message || 'Internal Server Error',
        statusCode,
        timestamp: new Date().toISOString(),
        path: req.originalUrl
    };

    // Include stack trace in development
    if (config.isDevelopment()) {
        errorResponse.stack = err.stack;
    }

    res.status(statusCode).json(errorResponse);
});

/**
 * Database initialization and server startup
 */
let server;
let models;

async function startServer() {
    try {
        console.log('🚀 Starting Secure Speech Therapy Backend...\n');

        // Initialize database
        console.log('📊 Initializing database...');
        models = await initializeDatabase();
        console.log('✅ Database initialized successfully\n');

        // Ensure new tables exist (CREATE TABLE IF NOT EXISTS — safe on any DB user)
        try {
            if (models.Exercise) await models.Exercise.sync({ force: false });
            if (models.Message) await models.Message.sync({ force: false });
            console.log('✅ Exercise and Message tables ready');
        } catch (e) {
            console.warn('⚠️  Table sync warning (non-fatal):', e.message);
        }

        // Run column migrations (add new columns if they do not yet exist)
        try {
            const { runLockoutMigration } = require('./migrations/addLockoutColumns');
            await runLockoutMigration(models.sequelize);
        } catch (e) {
            console.warn('⚠️  Lockout migration warning (non-fatal):', e.message);
        }

        // Start server
        const port = config.server.port;
        server = app.listen(port, () => {
            console.log('🎉 Server started successfully!');
            console.log(`🌐 Server running on port ${port}`);
            console.log(`📱 Environment: ${config.server.nodeEnv}`);
            console.log(`🔗 API Base URL: http://localhost:${port}/api/v1`);

            if (config.health.enabled) {
                console.log(`❤️  Health Check: http://localhost:${port}/api/health`);
            }

            console.log('\n📋 Available endpoints:');
            console.log(`  GET  /               - API information`);
            console.log(`  GET  /api/health     - Health check`);
            console.log(`  GET  /api/v1/users/test - Test endpoint`);
            console.log('\n✅ Backend is ready to receive requests!');

            // ── Security boot report ──
            const sslEnabled = config.server.nodeEnv === 'production' ||
                process.env.SSL_ENABLED === 'true';
            securityLog.serverStartupReport(port, config.server.nodeEnv, true, sslEnabled);
        });

        // Handle server errors
        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.error(`❌ Port ${port} is already in use`);
            } else {
                console.error('❌ Server error:', error.message);
            }
            process.exit(1);
        });

    } catch (error) {
        console.error('❌ Failed to start server:');
        console.error(error.message);
        process.exit(1);
    }
}

/**
 * Graceful shutdown handling
 */
async function gracefulShutdown(signal) {
    console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);

    if (server) {
        server.close(async (err) => {
            if (err) {
                console.error('❌ Error closing server:', err.message);
            } else {
                console.log('✅ HTTP server closed');
            }

            // Close database connection
            if (models) {
                try {
                    await closeConnection();
                    console.log('✅ Database connection closed');
                } catch (error) {
                    console.error('❌ Error closing database:', error.message);
                }
            }

            console.log('👋 Graceful shutdown completed');
            process.exit(0);
        });
    } else {
        process.exit(0);
    }
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    gracefulShutdown('UNCAUGHT_EXCEPTION');
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    gracefulShutdown('UNHANDLED_REJECTION');
});

// Start the server if this file is run directly
if (require.main === module) {
    startServer();
}

// Export for testing
module.exports = { app, startServer, gracefulShutdown };