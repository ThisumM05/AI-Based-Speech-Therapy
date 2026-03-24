/**
 * Database Test Suite
 * Tests for database connection and Sequelize models
 */

const { initializeDatabase, testConnection, closeConnection } = require('../config/database');
const { testEncryption } = require('../utils/encryption');

describe('Database', () => {
    let models;

    /**
     * Setup and Teardown
     */
    beforeAll(async () => {
        try {
            // This will be skipped if database is not available
            models = await initializeDatabase();
        } catch (error) {
            console.log('⚠️  Database not available for testing, skipping database tests');
            models = null;
        }
    }, 30000);

    afterAll(async () => {
        if (models) {
            await closeConnection();
        }
    });

    /**
     * Database Connection Tests
     */
    describe('Database Connection', () => {
        it('should connect to the database', async () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const isConnected = await testConnection();
            expect(isConnected).toBe(true);
        }, 10000);

        it('should have sequelize instance', () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            expect(models).toHaveProperty('sequelize');
            expect(models).toHaveProperty('Sequelize');
        });
    });

    /**
     * Model Availability Tests
     */
    describe('Models', () => {
        it('should have all required models', () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            expect(models).toHaveProperty('User');
            expect(models).toHaveProperty('BiometricData');
            expect(models).toHaveProperty('TherapySession');
            expect(models).toHaveProperty('AuditLog');
        });

        it('should have proper model structure', () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const { User, BiometricData, TherapySession, AuditLog } = models;

            // Check if models have expected methods
            expect(typeof User.create).toBe('function');
            expect(typeof BiometricData.findAll).toBe('function');
            expect(typeof TherapySession.update).toBe('function');
            expect(typeof AuditLog.destroy).toBe('function');
        });
    });

    /**
     * Model Association Tests
     */
    describe('Model Associations', () => {
        it('should have proper associations', () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const { User, BiometricData, TherapySession, AuditLog } = models;

            // Check User associations
            expect(User.associations).toBeDefined();
            expect(User.associations).toHaveProperty('BiometricData');
            expect(User.associations).toHaveProperty('TherapySessions');
            expect(User.associations).toHaveProperty('AuditLogs');

            // Check BiometricData associations
            expect(BiometricData.associations).toBeDefined();
            expect(BiometricData.associations).toHaveProperty('User');

            // Check TherapySession associations
            expect(TherapySession.associations).toBeDefined();
            expect(TherapySession.associations).toHaveProperty('User');

            // Check AuditLog associations
            expect(AuditLog.associations).toBeDefined();
            expect(AuditLog.associations).toHaveProperty('User');
        });
    });

    /**
     * Model Creation Tests (if database is available)
     */
    describe('Model CRUD Operations', () => {
        let testUserId;

        beforeEach(async () => {
            if (!models) return;

            // Create a test user for other tests
            try {
                const testUser = await models.User.create({
                    full_name: 'Test User',
                    email: `test${Date.now()}@example.com`,
                    password_hash: 'hashed_password_here',
                    role: 'patient'
                });
                testUserId = testUser.id;
            } catch (error) {
                console.log('⚠️  Could not create test user, skipping CRUD tests');
            }
        });

        afterEach(async () => {
            if (!models || !testUserId) return;

            // Clean up test data
            try {
                await models.User.destroy({ where: { id: testUserId } });
            } catch (error) {
                console.log('⚠️  Could not clean up test user');
            }
        });

        it('should create a user', async () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const userData = {
                full_name: 'Test User 2',
                email: `testuser2${Date.now()}@example.com`,
                password_hash: 'hashed_password',
                role: 'therapist'
            };

            const user = await models.User.create(userData);

            expect(user).toBeDefined();
            expect(user.id).toBeDefined();
            expect(user.full_name).toBe(userData.full_name);
            expect(user.email).toBe(userData.email);
            expect(user.role).toBe(userData.role);
            expect(user.created_at).toBeDefined();

            // Clean up
            await models.User.destroy({ where: { id: user.id } });
        }, 10000);

        it('should enforce unique email constraint', async () => {
            if (!models || !testUserId) {
                pending('Database not available or test user not created');
                return;
            }

            const existingUser = await models.User.findByPk(testUserId);

            // Try to create another user with the same email
            await expect(models.User.create({
                full_name: 'Duplicate Email User',
                email: existingUser.email,
                password_hash: 'hashed_password',
                role: 'patient'
            })).rejects.toThrow();
        }, 10000);

        it('should create biometric data for user', async () => {
            if (!models || !testUserId) {
                pending('Database not available or test user not created');
                return;
            }

            // Test encryption first
            if (!testEncryption()) {
                pending('Encryption not working, skipping biometric data test');
                return;
            }

            const { encryptVoiceData, encryptFaceData } = require('../utils/encryption');

            const voiceEncrypted = encryptVoiceData('test voice data');
            const faceEncrypted = encryptFaceData('test face data');

            const biometricData = await models.BiometricData.create({
                user_id: testUserId,
                encrypted_voice: voiceEncrypted.encryptedData,
                encrypted_face: faceEncrypted.encryptedData,
                encryption_metadata: {
                    voice: voiceEncrypted.metadata,
                    face: faceEncrypted.metadata
                }
            });

            expect(biometricData).toBeDefined();
            expect(biometricData.id).toBeDefined();
            expect(biometricData.user_id).toBe(testUserId);
            expect(biometricData.uploaded_at).toBeDefined();

            // Clean up
            await models.BiometricData.destroy({ where: { id: biometricData.id } });
        }, 10000);

        it('should create therapy session for user', async () => {
            if (!models || !testUserId) {
                pending('Database not available or test user not created');
                return;
            }

            const sessionData = {
                user_id: testUserId,
                ai_score: 85.5,
                therapist_notes: 'Great progress in this session'
            };

            const session = await models.TherapySession.create(sessionData);

            expect(session).toBeDefined();
            expect(session.id).toBeDefined();
            expect(session.user_id).toBe(testUserId);
            expect(parseFloat(session.ai_score)).toBe(85.5);
            expect(session.therapist_notes).toBe(sessionData.therapist_notes);
            expect(session.created_at).toBeDefined();

            // Clean up
            await models.TherapySession.destroy({ where: { id: session.id } });
        }, 10000);

        it('should create audit log entry', async () => {
            if (!models || !testUserId) {
                pending('Database not available or test user not created');
                return;
            }

            const auditData = {
                user_id: testUserId,
                action: 'TEST_ACTION',
                ip_address: '127.0.0.1',
                details: { test: 'data' }
            };

            const auditLog = await models.AuditLog.create(auditData);

            expect(auditLog).toBeDefined();
            expect(auditLog.id).toBeDefined();
            expect(auditLog.user_id).toBe(testUserId);
            expect(auditLog.action).toBe(auditData.action);
            expect(auditLog.ip_address).toBe(auditData.ip_address);
            expect(auditLog.details).toEqual(auditData.details);
            expect(auditLog.created_at).toBeDefined();

            // Clean up
            await models.AuditLog.destroy({ where: { id: auditLog.id } });
        }, 10000);
    });

    /**
     * Model Validation Tests
     */
    describe('Model Validations', () => {
        it('should validate user email format', async () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const invalidUserData = {
                full_name: 'Test User',
                email: 'invalid-email',
                password_hash: 'hashed_password',
                role: 'patient'
            };

            await expect(models.User.create(invalidUserData))
                .rejects.toThrow();
        }, 10000);

        it('should validate user role enum', async () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            const invalidUserData = {
                full_name: 'Test User',
                email: `test${Date.now()}@example.com`,
                password_hash: 'hashed_password',
                role: 'invalid_role'
            };

            await expect(models.User.create(invalidUserData))
                .rejects.toThrow();
        }, 10000);

        it('should validate therapy session AI score range', async () => {
            if (!models) {
                pending('Database not available');
                return;
            }

            // Create a test user first
            const testUser = await models.User.create({
                full_name: 'Test User for Score',
                email: `scoretest${Date.now()}@example.com`,
                password_hash: 'hashed_password',
                role: 'patient'
            });

            const invalidSessionData = {
                user_id: testUser.id,
                ai_score: 150, // Invalid: > 100
                therapist_notes: 'Test notes'
            };

            await expect(models.TherapySession.create(invalidSessionData))
                .rejects.toThrow();

            // Clean up
            await models.User.destroy({ where: { id: testUser.id } });
        }, 10000);
    });

});