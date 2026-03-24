/**
 * HTTPS Configuration and SSL Certificate Setup
 * Production-ready HTTPS configuration for secure data transmission
 */

const fs = require('fs');
const https = require('https');
const path = require('path');
const config = require('./index');

/**
 * SSL Certificate Management
 */
const SSLManager = {
    /**
     * Load SSL certificates for HTTPS
     * @param {string} certPath - Path to certificate directory
     * @returns {Object} SSL options for HTTPS server
     */
    loadSSLCertificates(certPath = './ssl') {
        try {
            const privateKeyPath = path.join(certPath, 'private-key.pem');
            const certificatePath = path.join(certPath, 'certificate.pem');
            const caCertificatePath = path.join(certPath, 'ca-certificate.pem');

            // Check if certificate files exist
            if (!fs.existsSync(privateKeyPath)) {
                throw new Error(`Private key not found: ${privateKeyPath}`);
            }
            if (!fs.existsSync(certificatePath)) {
                throw new Error(`Certificate not found: ${certificatePath}`);
            }

            const sslOptions = {
                key: fs.readFileSync(privateKeyPath, 'utf8'),
                cert: fs.readFileSync(certificatePath, 'utf8')
            };

            // Add CA certificate if available (for self-signed certificates)
            if (fs.existsSync(caCertificatePath)) {
                sslOptions.ca = fs.readFileSync(caCertificatePath, 'utf8');
            }

            console.log('✅ SSL certificates loaded successfully');
            return sslOptions;

        } catch (error) {
            console.error('❌ SSL certificate loading failed:', error.message);
            throw error;
        }
    },

    /**
     * Create self-signed certificates for development
     * @param {string} certPath - Path to store certificates
     */
    async createSelfSignedCertificates(certPath = './ssl') {
        const { exec } = require('child_process');
        const { promisify } = require('util');
        const execAsync = promisify(exec);

        try {
            // Create SSL directory if it doesn't exist
            if (!fs.existsSync(certPath)) {
                fs.mkdirSync(certPath, { recursive: true });
            }

            const privateKeyPath = path.join(certPath, 'private-key.pem');
            const certificatePath = path.join(certPath, 'certificate.pem');

            console.log('🔐 Generating self-signed SSL certificates...');

            // Generate private key
            await execAsync(`openssl genpkey -algorithm RSA -out "${privateKeyPath}" -pkcs8 -pkcs8`);

            // Generate self-signed certificate
            const certCommand = `openssl req -new -x509 -key "${privateKeyPath}" -out "${certificatePath}" -days 365 -subj "/C=US/ST=CA/L=San Francisco/O=Speech Therapy App/CN=localhost"`;
            await execAsync(certCommand);

            console.log('✅ Self-signed SSL certificates generated');
            console.log(`   Private Key: ${privateKeyPath}`);
            console.log(`   Certificate: ${certificatePath}`);

            return { privateKeyPath, certificatePath };

        } catch (error) {
            console.error('❌ Failed to generate self-signed certificates:', error.message);
            console.log('💡 Make sure OpenSSL is installed on your system');
            throw error;
        }
    },

    /**
     * Validate SSL certificate expiration
     * @param {string} certificatePath - Path to certificate file
     * @returns {Object} Certificate validation info
     */
    validateCertificate(certificatePath) {
        try {
            const cert = fs.readFileSync(certificatePath, 'utf8');
            const { exec } = require('child_process');

            return new Promise((resolve, reject) => {
                exec(`echo "${cert}" | openssl x509 -noout -dates`, (error, stdout, stderr) => {
                    if (error) {
                        reject(error);
                        return;
                    }

                    const lines = stdout.trim().split('\n');
                    const notBefore = lines[0].replace('notBefore=', '');
                    const notAfter = lines[1].replace('notAfter=', '');

                    const expirationDate = new Date(notAfter);
                    const daysUntilExpiration = Math.ceil((expirationDate - new Date()) / (1000 * 60 * 60 * 24));

                    resolve({
                        valid: daysUntilExpiration > 0,
                        notBefore: new Date(notBefore),
                        notAfter: expirationDate,
                        daysUntilExpiration,
                        isExpiringSoon: daysUntilExpiration <= 30
                    });
                });
            });

        } catch (error) {
            console.error('❌ Certificate validation failed:', error.message);
            throw error;
        }
    }
};

/**
 * HTTPS Server Configuration
 */
const HTTPSServer = {
    /**
     * Create and configure HTTPS server
     * @param {Object} app - Express application
     * @param {Object} options - HTTPS server options
     * @returns {Object} HTTPS server instance
     */
    createSecureServer(app, options = {}) {
        try {
            const httpsOptions = {
                ...options,
                // Security headers
                secureProtocol: 'TLSv1_2_method', // Enforce TLS 1.2+
                ciphers: [
                    'ECDHE-RSA-AES128-GCM-SHA256',
                    'ECDHE-RSA-AES256-GCM-SHA384',
                    'ECDHE-RSA-AES128-SHA256',
                    'ECDHE-RSA-AES256-SHA384'
                ].join(':'),
                honorCipherOrder: true
            };

            const httpsServer = https.createServer(httpsOptions, app);

            // Configure server security
            httpsServer.on('secureConnection', (tlsSocket) => {
                console.log(`🔒 Secure connection established: ${tlsSocket.remoteAddress}`);
            });

            httpsServer.on('clientError', (err, socket) => {
                console.error('❌ HTTPS Client Error:', err.message);
                socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
            });

            return httpsServer;

        } catch (error) {
            console.error('❌ HTTPS server creation failed:', error.message);
            throw error;
        }
    },

    /**
     * Setup HTTP to HTTPS redirect
     * @param {number} httpPort - HTTP port to redirect from
     * @param {number} httpsPort - HTTPS port to redirect to
     * @param {string} hostname - Server hostname
     */
    setupHTTPRedirect(httpPort = 80, httpsPort = 443, hostname = 'localhost') {
        const express = require('express');
        const redirectApp = express();

        redirectApp.use('*', (req, res) => {
            const httpsUrl = `https://${hostname}${httpsPort !== 443 ? ':' + httpsPort : ''}${req.originalUrl}`;

            console.log(`🔀 Redirecting HTTP to HTTPS: ${req.originalUrl} → ${httpsUrl}`);

            res.status(301).redirect(httpsUrl);
        });

        const httpServer = redirectApp.listen(httpPort, () => {
            console.log(`🔀 HTTP redirect server running on port ${httpPort}`);
            console.log(`   Redirecting all traffic to HTTPS port ${httpsPort}`);
        });

        return httpServer;
    }
};

/**
 * Security Headers for HTTPS
 */
const SecurityHeaders = {
    /**
     * Enhanced security headers middleware for HTTPS
     * @param {Object} req - Express request
     * @param {Object} res - Express response
     * @param {Function} next - Next middleware
     */
    enforceHTTPS(req, res, next) {
        // Strict Transport Security (HSTS)
        res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');

        // Upgrade insecure requests
        res.setHeader('Content-Security-Policy', 'upgrade-insecure-requests');

        // Secure cookies
        res.setHeader('Set-Cookie', 'HttpOnly; Secure; SameSite=Strict');

        // Additional security headers
        res.setHeader('X-Frame-Options', 'DENY');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

        next();
    },

    /**
     * Validate HTTPS connection
     * @param {Object} req - Express request
     * @param {Object} res - Express response
     * @param {Function} next - Next middleware
     */
    requireHTTPS(req, res, next) {
        if (!req.secure && req.get('x-forwarded-proto') !== 'https' && config.server.nodeEnv === 'production') {
            return res.status(403).json({
                error: 'HTTPS Required',
                message: 'This API requires a secure HTTPS connection',
                timestamp: new Date().toISOString()
            });
        }
        next();
    }
};

/**
 * Production HTTPS Configuration
 */
const ProductionConfig = {
    /**
     * Let's Encrypt SSL certificate setup (for production)
     * @param {string} domain - Domain name
     * @param {string} email - Email for Let's Encrypt
     */
    async setupLetsEncrypt(domain, email) {
        try {
            const { create: createACME } = require('acme-client');

            console.log(`🔐 Setting up Let's Encrypt SSL for domain: ${domain}`);

            // This is a simplified example - in production, use a proper ACME client
            const acmeClient = createACME({
                directoryUrl: 'https://acme-v02.api.letsencrypt.org/directory',
                accountKey: await createACME.createAccountKey()
            });

            // Create account
            const account = await acmeClient.createAccount({
                termsOfServiceAgreed: true,
                contact: [`mailto:${email}`]
            });

            console.log('✅ Let\'s Encrypt account created');
            console.log('💡 Complete the domain validation process to obtain certificates');

            return account;

        } catch (error) {
            console.error('❌ Let\'s Encrypt setup failed:', error.message);
            throw error;
        }
    },

    /**
     * Configure reverse proxy headers (Nginx/Apache)
     */
    configureReverseProxy() {
        return (req, res, next) => {
            // Trust reverse proxy headers
            if (req.get('X-Forwarded-Proto') === 'https') {
                req.secure = true;
            }

            if (req.get('X-Forwarded-For')) {
                req.ip = req.get('X-Forwarded-For').split(',')[0].trim();
            }

            next();
        };
    }
};

module.exports = {
    SSLManager,
    HTTPSServer,
    SecurityHeaders,
    ProductionConfig
};