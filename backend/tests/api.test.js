/**
* API Routes Test Suite
* Tests for the main API endpoints using Jest and Supertest
*/

const request = require('supertest');
const { app } = require('../server');

// Test timeout for API calls
const TEST_TIMEOUT = 10000;

describe('API Routes', () => {

    /**
     * Root Route Tests
     */
    describe('GET /', () => {
        it('should return API information', async () => {
            const response = await request(app)
                .get('/')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('version');
            expect(response.body).toHaveProperty('environment');
            expect(response.body.message).toContain('Secure Speech Therapy Backend API');
        }, TEST_TIMEOUT);
    });

    /**
     * Health Check Tests
     */
    describe('GET /api/health', () => {
        it('should return health status', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            expect(response.body).toHaveProperty('status');
            expect(response.body).toHaveProperty('timestamp');
            expect(response.body).toHaveProperty('environment');
            expect(response.body).toHaveProperty('uptime');
            expect(response.body.status).toBe('ok');
        }, TEST_TIMEOUT);

        it('should include database status', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            expect(response.body).toHaveProperty('database');
            expect(['connected', 'disconnected']).toContain(response.body.database);
        }, TEST_TIMEOUT);

        it('should include memory usage', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            expect(response.body).toHaveProperty('memory');
            expect(response.body.memory).toHaveProperty('used');
            expect(response.body.memory).toHaveProperty('total');
            expect(typeof response.body.memory.used).toBe('number');
        }, TEST_TIMEOUT);
    });

    /**
     * API Version Tests
     */
    describe('GET /api', () => {
        it('should return API version information', async () => {
            const response = await request(app)
                .get('/api')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('versions');
            expect(response.body).toHaveProperty('currentVersion');
            expect(response.body.currentVersion).toBe('v1');
        }, TEST_TIMEOUT);

        it('should list available versions', async () => {
            const response = await request(app)
                .get('/api')
                .expect(200);

            expect(response.body.versions).toHaveProperty('v1');
            expect(response.body.versions.v1).toHaveProperty('status');
            expect(response.body.versions.v1.status).toBe('active');
        }, TEST_TIMEOUT);
    });

    /**
     * API v1 Root Tests
     */
    describe('GET /api/v1', () => {
        it('should return v1 API information', async () => {
            const response = await request(app)
                .get('/api/v1')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('version');
            expect(response.body).toHaveProperty('endpoints');
            expect(response.body.message).toContain('API v1');
        }, TEST_TIMEOUT);

        it('should list available endpoints', async () => {
            const response = await request(app)
                .get('/api/v1')
                .expect(200);

            expect(response.body.endpoints).toHaveProperty('users');
            expect(response.body.endpoints).toHaveProperty('health');
            expect(response.body.endpoints).toHaveProperty('docs');
        }, TEST_TIMEOUT);
    });

    /**
     * API Documentation Tests
     */
    describe('GET /api/v1/docs', () => {
        it('should return API documentation', async () => {
            const response = await request(app)
                .get('/api/v1/docs')
                .expect(200);

            expect(response.body).toHaveProperty('title');
            expect(response.body).toHaveProperty('version');
            expect(response.body).toHaveProperty('description');
            expect(response.body).toHaveProperty('endpoints');
            expect(Array.isArray(response.body.endpoints)).toBe(true);
        }, TEST_TIMEOUT);

        it('should include authentication information', async () => {
            const response = await request(app)
                .get('/api/v1/docs')
                .expect(200);

            expect(response.body).toHaveProperty('authentication');
            expect(response.body.authentication).toHaveProperty('type');
        }, TEST_TIMEOUT);
    });

    /**
     * User Routes Tests
     */
    describe('GET /api/v1/users', () => {
        it('should return user endpoints information', async () => {
            const response = await request(app)
                .get('/api/v1/users')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('endpoints');
            expect(Array.isArray(response.body.endpoints)).toBe(true);
        }, TEST_TIMEOUT);
    });

    /**
     * User Test Endpoint Tests
     */
    describe('GET /api/v1/users/test', () => {
        it('should return test endpoint data', async () => {
            const response = await request(app)
                .get('/api/v1/users/test')
                .expect(200);

            expect(response.body).toHaveProperty('message');
            expect(response.body).toHaveProperty('timestamp');
            expect(response.body).toHaveProperty('environment');
            expect(response.body.message).toContain('working correctly');
        }, TEST_TIMEOUT);

        it('should include database status', async () => {
            const response = await request(app)
                .get('/api/v1/users/test')
                .expect(200);

            expect(response.body).toHaveProperty('database');
            expect(response.body.database).toHaveProperty('status');
        }, TEST_TIMEOUT);

        it('should include encryption status', async () => {
            const response = await request(app)
                .get('/api/v1/users/test')
                .expect(200);

            expect(response.body).toHaveProperty('encryption');
            expect(response.body.encryption).toHaveProperty('status');
            expect(response.body.encryption.status).toBe('configured');
        }, TEST_TIMEOUT);

        it('should include request information', async () => {
            const response = await request(app)
                .get('/api/v1/users/test')
                .expect(200);

            expect(response.body).toHaveProperty('request');
            expect(response.body.request).toHaveProperty('method');
            expect(response.body.request).toHaveProperty('url');
            expect(response.body.request.method).toBe('GET');
        }, TEST_TIMEOUT);

        it('should include server information', async () => {
            const response = await request(app)
                .get('/api/v1/users/test')
                .expect(200);

            expect(response.body).toHaveProperty('server');
            expect(response.body.server).toHaveProperty('uptime');
            expect(response.body.server).toHaveProperty('memory');
            expect(response.body.server).toHaveProperty('nodeVersion');
        }, TEST_TIMEOUT);
    });

    /**
     * 404 Error Tests
     */
    describe('404 Error Handling', () => {
        it('should return 404 for unknown routes', async () => {
            const response = await request(app)
                .get('/api/non-existent')
                .expect(404);

            expect(response.body).toHaveProperty('error');
            expect(response.body).toHaveProperty('statusCode');
            expect(response.body.statusCode).toBe(404);
        }, TEST_TIMEOUT);

        it('should return 404 for unknown API versions', async () => {
            const response = await request(app)
                .get('/api/v99/test')
                .expect(404);

            expect(response.body).toHaveProperty('error');
            expect(response.body.error).toContain('version not found');
        }, TEST_TIMEOUT);

        it('should return 404 for unknown v1 endpoints', async () => {
            const response = await request(app)
                .get('/api/v1/unknown')
                .expect(404);

            expect(response.body).toHaveProperty('error');
            expect(response.body).toHaveProperty('availableEndpoints');
        }, TEST_TIMEOUT);
    });

    /**
     * CORS Tests
     */
    describe('CORS Headers', () => {
        it('should include CORS headers', async () => {
            const response = await request(app)
                .get('/api/health')
                .expect(200);

            expect(response.headers).toHaveProperty('access-control-allow-origin');
        }, TEST_TIMEOUT);

        it('should handle OPTIONS requests', async () => {
            await request(app)
                .options('/api/v1/users/test')
                .expect(204);
        }, TEST_TIMEOUT);
    });

    /**
     * Security Headers Tests
     */
    describe('Security Headers', () => {
        it('should include security headers from helmet', async () => {
            const response = await request(app)
                .get('/')
                .expect(200);

            // Check for common security headers set by helmet
            expect(response.headers).toHaveProperty('x-content-type-options');
            expect(response.headers).toHaveProperty('x-frame-options');
            expect(response.headers).toHaveProperty('x-xss-protection');
        }, TEST_TIMEOUT);
    });

});