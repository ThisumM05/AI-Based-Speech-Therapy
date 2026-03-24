/**
 * Authentication System Tests
 * Tests for user registration, login, and JWT authentication
 */

const request = require('supertest');
const app = require('../server');
const { models } = require('../models');

describe('Authentication System', () => {
    let server;
    let testUser;
    let authToken;

    beforeAll(async () => {
        // Start server for testing
        server = app.listen(0); // Use random available port

        // Sync database (create tables if they don't exist)
        await models.sequelize.sync({ force: false });

        console.log('🧪 Test server started');
    });

    afterAll(async () => {
        // Clean up test data
        if (testUser) {
            await models.User.destroy({ where: { email: testUser.email } });
        }

        // Close database connection
        await models.sequelize.close();

        // Close server
        if (server) {
            server.close();
        }

        console.log('🧪 Test server stopped');
    });

    describe('POST /api/v1/auth/register', () => {
        it('should register a new user with valid data', async () => {
            const userData = {
                full_name: 'Test Patient',
                email: 'testpatient@example.com',
                password: 'TestPass123!',
                role: 'patient'
            };

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(userData)
                .expect(201);

            expect(response.body.message).toBe('User registered successfully');
            expect(response.body.user).toBeDefined();
            expect(response.body.user.email).toBe(userData.email);
            expect(response.body.user.role).toBe('patient');
            expect(response.body.user.password_hash).toBeUndefined(); // Should not return password

            testUser = userData; // Store for cleanup
        });

        it('should fail to register user with invalid email', async () => {
            const userData = {
                full_name: 'Test User',
                email: 'invalid-email',
                password: 'TestPass123!',
                role: 'patient'
            };

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.error).toBe('Validation failed');
        });

        it('should fail to register user with weak password', async () => {
            const userData = {
                full_name: 'Test User',
                email: 'weakpass@example.com',
                password: '123',
                role: 'patient'
            };

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(userData)
                .expect(400);

            expect(response.body.error).toBe('Validation failed');
        });

        it('should fail to register duplicate email', async () => {
            const userData = {
                full_name: 'Duplicate User',
                email: 'testpatient@example.com', // Same email as first test
                password: 'TestPass123!',
                role: 'patient'
            };

            const response = await request(app)
                .post('/api/v1/auth/register')
                .send(userData)
                .expect(409);

            expect(response.body.error).toBe('User already exists');
        });
    });

    describe('POST /api/v1/auth/login', () => {
        it('should login with valid credentials', async () => {
            const loginData = {
                email: 'testpatient@example.com',
                password: 'TestPass123!'
            };

            const response = await request(app)
                .post('/api/v1/auth/login')
                .send(loginData)
                .expect(200);

            expect(response.body.message).toBe('Login successful');
            expect(response.body.accessToken).toBeDefined();
            expect(response.body.tokenType).toBe('Bearer');
            expect(response.body.user).toBeDefined();
            expect(response.body.user.email).toBe(loginData.email);

            authToken = response.body.accessToken; // Store for authenticated requests
        });

        it('should fail login with invalid email', async () => {
            const loginData = {
                email: 'nonexistent@example.com',
                password: 'TestPass123!'
            };

            const response = await request(app)
                .post('/api/v1/auth/login')
                .send(loginData)
                .expect(401);

            expect(response.body.error).toBe('Invalid credentials');
        });

        it('should fail login with invalid password', async () => {
            const loginData = {
                email: 'testpatient@example.com',
                password: 'wrongpassword'
            };

            const response = await request(app)
                .post('/api/v1/auth/login')
                .send(loginData)
                .expect(401);

            expect(response.body.error).toBe('Invalid credentials');
        });

        it('should fail login with missing fields', async () => {
            const response = await request(app)
                .post('/api/v1/auth/login')
                .send({ email: 'test@example.com' }) // Missing password
                .expect(400);

            expect(response.body.error).toBe('Validation failed');
        });
    });

    describe('GET /api/v1/auth/profile', () => {
        it('should get user profile with valid token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.message).toBe('Profile retrieved successfully');
            expect(response.body.user).toBeDefined();
            expect(response.body.user.email).toBe('testpatient@example.com');
            expect(response.body.user.password_hash).toBeUndefined();
        });

        it('should fail to get profile without token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/profile')
                .expect(401);

            expect(response.body.error).toBe('Access denied');
        });

        it('should fail to get profile with invalid token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/profile')
                .set('Authorization', 'Bearer invalid-token')
                .expect(401);

            expect(response.body.error).toBe('Invalid token');
        });
    });

    describe('GET /api/v1/auth/verify', () => {
        it('should verify valid token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/verify')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.message).toBe('Token is valid');
            expect(response.body.user).toBeDefined();
        });

        it('should fail to verify invalid token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/verify')
                .set('Authorization', 'Bearer invalid-token')
                .expect(401);

            expect(response.body.error).toBe('Invalid token');
        });
    });

    describe('PUT /api/v1/auth/profile', () => {
        it('should update profile with valid data', async () => {
            const updateData = {
                full_name: 'Updated Test Patient'
            };

            const response = await request(app)
                .put('/api/v1/auth/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .send(updateData)
                .expect(200);

            expect(response.body.message).toBe('Profile updated successfully');
            expect(response.body.user.full_name).toBe(updateData.full_name);
        });

        it('should fail to update profile without authentication', async () => {
            const response = await request(app)
                .put('/api/v1/auth/profile')
                .send({ full_name: 'Unauthorized Update' })
                .expect(401);

            expect(response.body.error).toBe('Access denied');
        });
    });

    describe('POST /api/v1/auth/logout', () => {
        it('should logout successfully', async () => {
            const response = await request(app)
                .post('/api/v1/auth/logout')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.message).toBe('Logout successful');
        });

        it('should fail to logout without token', async () => {
            const response = await request(app)
                .post('/api/v1/auth/logout')
                .expect(401);

            expect(response.body.error).toBe('Access denied');
        });
    });

    describe('Authentication Middleware', () => {
        it('should allow access to public endpoints', async () => {
            const response = await request(app)
                .get('/api/v1/health')
                .expect(200);

            expect(response.body.status).toBe('OK');
        });

        it('should block access to protected endpoints without token', async () => {
            const response = await request(app)
                .get('/api/v1/auth/profile')
                .expect(401);

            expect(response.body.error).toBe('Access denied');
        });
    });

    describe('Password Security', () => {
        it('should hash passwords securely', async () => {
            const user = await models.User.findOne({
                where: { email: 'testpatient@example.com' }
            });

            expect(user.password_hash).toBeDefined();
            expect(user.password_hash).not.toBe('TestPass123!'); // Should be hashed
            expect(user.password_hash.length).toBeGreaterThan(50); // Bcrypt hashes are long
        });
    });

    describe('JWT Token Security', () => {
        it('should include proper token claims', async () => {
            const jwt = require('jsonwebtoken');
            const config = require('../config');

            const decoded = jwt.verify(authToken, config.security.jwtSecret);

            expect(decoded.id).toBeDefined();
            expect(decoded.email).toBe('testpatient@example.com');
            expect(decoded.role).toBe('patient');
            expect(decoded.iat).toBeDefined(); // Issued at
            expect(decoded.exp).toBeDefined(); // Expires
        });
    });

    describe('Role-Based Access Control', () => {
        it('should include role in user data', async () => {
            const response = await request(app)
                .get('/api/v1/auth/profile')
                .set('Authorization', `Bearer ${authToken}`)
                .expect(200);

            expect(response.body.user.role).toBe('patient');
        });
    });
});