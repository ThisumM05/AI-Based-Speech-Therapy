/**
 * Secure Server Setup with HTTPS and Enhanced Security Features
 * Production-ready implementation with AES encryption, audit logging, and HTTPS
 */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Configuration and security modules
const config = require('./config');
const { initializeDatabase, closeConnection, healthCheck } = require('./config/database');
const { SSLManager, HTTPSServer, SecurityHeaders, ProductionConfig } = require('./config/https');
const { auditRequestMiddleware, suspiciousActivityDetection, logSecurityEvent } = require('./middleware/auditLogger');

// Initialize Express app
const app = express();

/**
 * Security Configuration
 */
async function configureSecurity() {
    console.log('🔐 Configuring security features...');

    // Enhanced Helmet configuration for HTTPS
    app.use(helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                scriptSrc: ["'self'"],
                imgSrc: ["'self'", "data:", "https:"],
                connectSrc: ["'self'"],
                fontSrc: ["'self'"],
                objectSrc: ["'none'"],
                mediaSrc: ["'self'"],
                frameSrc: ["'none'"],
                upgradeInsecureRequests: [],
            },
        },
        hsts: {
            maxAge: 31536000, // 1 year
            includeSubDomains: true,
            preload: true
        },
        crossOriginEmbedderPolicy: { policy: "require-corp" },
        crossOriginOpenerPolicy: { policy: "same-origin" },
        crossOriginResourcePolicy: { policy: "cross-origin" }
    }));

    // CORS configuration with enhanced security
    app.use(cors({
        origin: config.cors.origins,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
        exposedHeaders: ['X-Total-Count', 'X-Encryption-Status'],
        maxAge: 86400 // 24 hours
    }));

    // Trust proxy for production deployment
    if (config.server.trustProxy) {
        app.set('trust proxy', 1);
        app.use(ProductionConfig.configureReverseProxy());
    }

    // Enforce HTTPS in production
    if (config.server.nodeEnv === 'production') {
        app.use(SecurityHeaders.requireHTTPS);
    }

    // Enhanced security headers
    app.use(SecurityHeaders.enforceHTTPS);

    console.log('✅ Security configuration completed');
}

/**
 * Middleware Configuration
 */
async function configureMiddleware() {
    console.log('⚙️ Configuring middleware...');

    // Body parser with size limits
    app.use(express.json({
        limit: config.upload.maxFileSize,
        strict: true,
        verify: (req, res, buf) => {
            // Log large requests
            if (buf.length > 1024 * 1024) { // 1MB
                logSecurityEvent('LARGE_REQUEST_DETECTED', req, {
                    size: buf.length,
                    sizeFormatted: `${(buf.length / 1024 / 1024).toFixed(2)} MB`,
                    severity: 'MEDIUM'
                });
            }
        }
    }));

    app.use(express.urlencoded({
        extended: true,
        limit: config.upload.maxFileSize
    }));

    // Comprehensive audit logging
    app.use(auditRequestMiddleware);
    app.use(suspiciousActivityDetection);

    // Request logging for development
    if (config.isDevelopment()) {
        app.use((req, res, next) => {
            const emoji = req.secure ? '🔒' : '🔓';
            console.log(`${emoji} ${new Date().toISOString()} - ${req.method} ${req.url}`);
            next();
        });
    }

    console.log('✅ Middleware configuration completed');
}

/**
 * Routes Configuration
 */
function configureRoutes() {
    console.log('🛣️ Configuring API routes...');

    // Health check route
    if (config.health.enabled) {
        app.get('/api/health', async (req, res) => {
            try {
                const dbHealthy = await healthCheck();
                const sslEnabled = req.secure || req.get('x-forwarded-proto') === 'https';

                const healthStatus = {
                    status: 'ok',
                    timestamp: new Date().toISOString(),
                    environment: config.server.nodeEnv,
                    version: require('./package.json').version,
                    uptime: process.uptime(),
                    database: dbHealthy ? 'connected' : 'disconnected',
                    ssl: sslEnabled ? 'enabled' : 'disabled',
                    security: {
                        httpsEnforced: config.server.nodeEnv === 'production',
                        auditLoggingEnabled: true,
                        encryptionEnabled: true,
                        suspiciousActivityDetection: true
                    },
                    memory: {
                        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024 * 100) / 100,
                        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024 * 100) / 100,
                    }
                };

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

    // Mount API routes
    app.use('/api', require('./routes/api'));

    // Root route
    app.get('/', (req, res) => {
        const sslEnabled = req.secure || req.get('x-forwarded-proto') === 'https';
        res.json({
            message: 'Secure Speech Therapy Backend API',
            version: require('./package.json').version,
            environment: config.server.nodeEnv,
            apiVersion: 'v1',
            security: {
                ssl: sslEnabled ? 'enabled' : 'disabled',
                encryptionEnabled: true,
                auditLoggingEnabled: true
            },
            endpoints: {
                health: config.health.enabled ? '/api/health' : 'disabled',
                documentation: '/api/v1/docs',
                api: '/api/v1'
            },
            timestamp: new Date().toISOString()
        });
    });

    console.log('✅ Routes configuration completed');
}

/**
 * Error Handling Configuration
 */
function configureErrorHandling() {
    console.log('❌ Configuring error handling...');

    // 404 Handler
    app.use('*', (req, res) => {
        logSecurityEvent('ROUTE_NOT_FOUND', req, {
            url: req.originalUrl,
            method: req.method,
            severity: 'LOW'
        });

        res.status(404).json({
            error: 'Route not found',
            message: `Cannot ${req.method} ${req.originalUrl}`,
            statusCode: 404,
            timestamp: new Date().toISOString()
        });
    });

    // Global error handler
    app.use((err, req, res, next) => {
        // Log error with enhanced details
        console.error('❌ Server Error:');
        console.error(`  URL: ${req.method} ${req.originalUrl}`);
        console.error(`  IP: ${req.ip}`);
        console.error(`  User-Agent: ${req.get('User-Agent')}`);
        console.error(`  Error: ${err.message}`);
        console.error(`  Stack: ${err.stack}`);

        // Log security event for server errors
        logSecurityEvent('SERVER_ERROR', req, {
            error: err.message,
            stack: err.stack,
            severity: 'HIGH'
        });

        // Determine error type and response
        let statusCode = 500;
        let errorMessage = 'Internal server error';

        if (err.name === 'ValidationError') {
            statusCode = 400;
            errorMessage = 'Validation error';
        } else if (err.name === 'UnauthorizedError') {
            statusCode = 401;
            errorMessage = 'Unauthorized access';
        } else if (err.name === 'ForbiddenError') {
            statusCode = 403;
            errorMessage = 'Access forbidden';
        }

        res.status(statusCode).json({
            error: errorMessage,
            message: config.isDevelopment() ? err.message : 'An error occurred while processing your request',
            statusCode,
            timestamp: new Date().toISOString(),
            requestId: req.id || 'unknown'
        });
    });

    console.log('✅ Error handling configuration completed');
}

/**
 * HTTPS Server Initialization
 */
async function initializeHTTPSServer() {
    console.log('🚀 Initializing HTTPS server...');

    try {
        let httpsServer;
        const httpsPort = config.server.httpsPort || 3443;
        const httpPort = config.server.port || 3000;

        if (config.server.nodeEnv === 'production') {
            // Production HTTPS setup
            console.log('🏭 Production mode: Setting up production HTTPS...');

            const sslOptions = SSLManager.loadSSLCertificates('./ssl');
            httpsServer = HTTPSServer.createSecureServer(app, sslOptions);

            // Setup HTTP to HTTPS redirect
            HTTPSServer.setupHTTPRedirect(httpPort, httpsPort, config.server.hostname);

        } else {
            // Development HTTPS setup with self-signed certificates
            console.log('🔧 Development mode: Setting up development HTTPS...');

            try {
                const sslOptions = SSLManager.loadSSLCertificates('./ssl');
                httpsServer = HTTPSServer.createSecureServer(app, sslOptions);
            } catch (error) {
                console.log('📝 SSL certificates not found, generating self-signed certificates...');
                await SSLManager.createSelfSignedCertificates('./ssl');

                const sslOptions = SSLManager.loadSSLCertificates('./ssl');
                httpsServer = HTTPSServer.createSecureServer(app, sslOptions);
            }
        }

        // Start HTTPS server
        httpsServer.listen(httpsPort, () => {
            console.log('');
            console.log('🎉 ================================');
            console.log('🔒 SECURE SERVER STARTED SUCCESSFULLY');
            console.log('🎉 ================================');
            console.log('');
            console.log(`🌐 HTTPS Server: https://localhost:${httpsPort}`);
            console.log(`📊 Environment: ${config.server.nodeEnv}`);
            console.log(`🔐 SSL/TLS: Enabled`);
            console.log(`📡 API Base: https://localhost:${httpsPort}/api/v1`);
            console.log('');
            console.log('🛡️ SECURITY FEATURES ENABLED:');
            console.log('  ✅ AES-256-GCM File Encryption');
            console.log('  ✅ Comprehensive Audit Logging');
            console.log('  ✅ HTTPS/TLS Encryption');
            console.log('  ✅ Suspicious Activity Detection');
            console.log('  ✅ Role-Based Access Control');
            console.log('  ✅ JWT Authentication');
            console.log('  ✅ Security Headers');
            console.log('');
            console.log('📚 API ENDPOINTS:');
            console.log(`  🔐 Authentication: https://localhost:${httpsPort}/api/v1/auth`);
            console.log(`  👑 Admin Panel: https://localhost:${httpsPort}/api/v1/admin`);
            console.log(`  🩺 Therapist Portal: https://localhost:${httpsPort}/api/v1/therapist`);
            console.log(`  👤 Patient Portal: https://localhost:${httpsPort}/api/v1/patient`);
            console.log(`  📁 Encrypted Files: https://localhost:${httpsPort}/api/v1/biometric`);
            console.log(`  💊 Health Check: https://localhost:${httpsPort}/api/health`);
            console.log('');

            // Log security initialization
            logSecurityEvent('SERVER_STARTED', null, {
                port: httpsPort,
                environment: config.server.nodeEnv,
                sslEnabled: true,
                securityFeatures: [
                    'AES_ENCRYPTION',
                    'AUDIT_LOGGING',
                    'HTTPS_TLS',
                    'SUSPICIOUS_ACTIVITY_DETECTION',
                    'RBAC',
                    'JWT_AUTHENTICATION',
                    'SECURITY_HEADERS'
                ],
                severity: 'LOW'
            });
        });

        // Also start HTTP server for development
        if (config.isDevelopment()) {
            app.listen(httpPort, () => {
                console.log(`🔓 HTTP Server (Development): http://localhost:${httpPort}`);
                console.log(`   (Redirects to HTTPS in production)`);
                console.log('');
            });
        }

        return httpsServer;

    } catch (error) {
        console.error('❌ Failed to initialize HTTPS server:', error.message);
        process.exit(1);
    }
}

/**
 * Graceful Shutdown
 */
function setupGracefulShutdown(server) {
    const shutdown = async (signal) => {
        console.log(`\n🛑 Received ${signal}. Gracefully shutting down...`);

        // Log shutdown event
        await logSecurityEvent('SERVER_SHUTDOWN', null, {
            signal,
            reason: 'GRACEFUL_SHUTDOWN',
            severity: 'LOW'
        });

        server.close(async () => {
            console.log('✅ HTTPS server closed');

            // Close database connection
            try {
                await closeConnection();
                console.log('✅ Database connection closed');
            } catch (error) {
                console.error('❌ Error closing database:', error.message);
            }

            console.log('👋 Server shutdown complete');
            process.exit(0);
        });

        // Force close after 30 seconds
        setTimeout(() => {
            console.error('❌ Could not close connections in time, forcefully shutting down');
            process.exit(1);
        }, 30000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}

/**
 * Main Server Initialization
 */
async function startSecureServer() {
    try {
        console.log('🚀 Starting Secure Speech Therapy Backend Server...');
        console.log(`📅 ${new Date().toISOString()}`);
        console.log('');

        // Initialize database
        await initializeDatabase();
        console.log('✅ Database connected');

        // Configure security, middleware, routes, and error handling
        await configureSecurity();
        await configureMiddleware();
        configureRoutes();
        configureErrorHandling();

        // Initialize HTTPS server
        const server = await initializeHTTPSServer();

        // Setup graceful shutdown
        setupGracefulShutdown(server);

    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
}

// Start the server if this file is run directly
if (require.main === module) {
    startSecureServer();
}

module.exports = { app, startSecureServer };