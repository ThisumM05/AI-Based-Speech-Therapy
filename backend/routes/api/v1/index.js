/**
 * API v1 Routes Index
 * Main router for version 1 of the API
 */

const express = require('express');
const router = express.Router();

/**
 * API v1 Information Route
 */
router.get('/', (req, res) => {
    res.json({
        message: 'Secure Speech Therapy API v1',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
            auth: '/api/v1/auth',
            admin: '/api/v1/admin',
            therapist: '/api/v1/therapist',
            patient: '/api/v1/patient',
            users: '/api/v1/users',
            biometric: '/api/v1/biometric',
            ai: '/api/v1/ai',
            health: '/api/health',
            docs: '/api/v1/docs'
        },
        status: 'active'
    });
});

/**
 * API Documentation Route
 */
router.get('/docs', (req, res) => {
    res.json({
        title: 'Secure Speech Therapy API Documentation',
        version: '1.0.0',
        description: 'REST API for Secure AI-Based Speech Therapy Web Application',
        baseUrl: `${req.protocol}://${req.get('host')}/api/v1`,
        endpoints: [
            {
                path: '/auth/register',
                method: 'POST',
                description: 'Register a new user account',
                parameters: ['full_name', 'email', 'password', 'role (optional)'],
                access: 'Public',
                responses: {
                    201: 'User registered successfully',
                    409: 'User already exists',
                    400: 'Validation error'
                }
            },
            {
                path: '/auth/login',
                method: 'POST',
                description: 'Login user and receive JWT token',
                parameters: ['email', 'password'],
                access: 'Public',
                responses: {
                    200: 'Login successful with JWT token',
                    401: 'Invalid credentials'
                }
            },
            {
                path: '/auth/profile',
                method: 'GET',
                description: 'Get current user profile (requires authentication)',
                parameters: [],
                access: 'Authenticated Users',
                responses: {
                    200: 'User profile data',
                    401: 'Authentication required'
                }
            },
            {
                path: '/admin/users',
                method: 'GET',
                description: 'Get all users with pagination',
                parameters: ['page', 'limit', 'sortBy', 'sortOrder'],
                access: 'Admin Only',
                responses: {
                    200: 'Users list retrieved',
                    403: 'Admin access required'
                }
            },
            {
                path: '/admin/stats',
                method: 'GET',
                description: 'Get system statistics',
                parameters: [],
                access: 'Admin Only',
                responses: {
                    200: 'System statistics',
                    403: 'Admin access required'
                }
            },
            {
                path: '/therapist/patients',
                method: 'GET',
                description: 'Get assigned patients',
                parameters: ['page', 'limit'],
                access: 'Therapist, Admin',
                responses: {
                    200: 'Assigned patients list',
                    403: 'Therapist access required'
                }
            },
            {
                path: '/therapist/sessions',
                method: 'POST',
                description: 'Create new therapy session',
                parameters: ['patient_id', 'session_type', 'notes'],
                access: 'Therapist, Admin',
                responses: {
                    201: 'Session created successfully',
                    403: 'Therapist access required'
                }
            },
            {
                path: '/patient/profile',
                method: 'GET',
                description: 'Get patient profile with session summary',
                parameters: [],
                access: 'Patient, Therapist, Admin',
                responses: {
                    200: 'Patient profile data',
                    403: 'Patient access required'
                }
            },
            {
                path: '/patient/sessions',
                method: 'GET',
                description: 'Get patient therapy sessions',
                parameters: ['page', 'limit', 'status'],
                access: 'Patient, Therapist, Admin',
                responses: {
                    200: 'Patient sessions list',
                    403: 'Patient access required'
                }
            },
            {
                path: '/users/test',
                method: 'GET',
                description: 'Test endpoint for user routes',
                parameters: [],
                access: 'Public',
                responses: {
                    200: 'Success response with test data'
                }
            },
            {
                path: '/ai/analyze/voice',
                method: 'POST',
                description: 'Analyze voice recording using AI for speech therapy',
                parameters: ['voiceRecording (file)', 'session_id', 'analysis_type (optional)'],
                access: 'Patient, Therapist',
                responses: {
                    200: 'Voice analysis completed with feedback',
                    400: 'Missing required fields',
                    403: 'Insufficient permissions'
                }
            },
            {
                path: '/ai/analyze/facial',
                method: 'POST',
                description: 'Analyze facial image for lip movement and expression therapy',
                parameters: ['facialImage (file)', 'session_id', 'analysis_type (optional)'],
                access: 'Patient, Therapist',
                responses: {
                    200: 'Facial analysis completed with feedback',
                    400: 'Missing required fields',
                    403: 'Insufficient permissions'
                }
            },
            {
                path: '/ai/analyze/video',
                method: 'POST',
                description: 'Analyze video session for comprehensive speech therapy feedback',
                parameters: ['videoSession (file)', 'session_id', 'analysis_type (optional)'],
                access: 'Patient, Therapist',
                responses: {
                    200: 'Video analysis completed with comprehensive feedback',
                    400: 'Missing required fields',
                    403: 'Insufficient permissions'
                }
            },
            {
                path: '/ai/results/:analysisId',
                method: 'GET',
                description: 'Get AI analysis results by ID',
                parameters: ['analysisId (path parameter)'],
                access: 'Owner, Therapist, Admin',
                responses: {
                    200: 'Analysis results retrieved',
                    404: 'Analysis not found',
                    403: 'Access denied'
                }
            },
            {
                path: '/ai/results/:analysisId/review',
                method: 'PUT',
                description: 'Therapist review and approval of AI analysis results',
                parameters: ['analysisId (path)', 'review_notes', 'approved (boolean)', 'feedback_modifications (optional)'],
                access: 'Therapist Only',
                responses: {
                    200: 'Review completed',
                    404: 'Analysis not found',
                    403: 'Therapist access required'
                }
            },
            {
                path: '/ai/training-data/summary',
                method: 'GET',
                description: 'Get AI training data summary for model improvement',
                parameters: ['training_type (optional)', 'data_category (optional)'],
                access: 'Therapist, Admin',
                responses: {
                    200: 'Training data summary retrieved',
                    403: 'Therapist access required'
                }
            },
            {
                path: '/health',
                method: 'GET',
                description: 'Health check endpoint',
                parameters: [],
                access: 'Public',
                responses: {
                    200: 'Service is healthy',
                    503: 'Service is unhealthy'
                }
            }
        ],
        authentication: {
            type: 'Bearer Token (JWT)',
            description: 'JWT tokens required for authenticated endpoints. Include in Authorization header as "Bearer <token>"',
            roles: {
                admin: 'Full system access, can manage all users and view all data',
                therapist: 'Can manage assigned patients, create/update sessions, view patient data',
                patient: 'Can view own profile, sessions, and biometric data'
            }
        },
        errors: {
            400: 'Bad Request - Invalid input data',
            401: 'Unauthorized - Authentication required',
            403: 'Forbidden - Insufficient permissions',
            404: 'Not Found - Resource does not exist',
            409: 'Conflict - Resource already exists',
            422: 'Unprocessable Entity - Validation failed',
            500: 'Internal Server Error - Server malfunction'
        }
    });
});

/**
 * Mount Route Modules
 */
// Authentication routes (public access)
router.use('/auth', require('./auth.routes'));

// Admin routes (admin only)
router.use('/admin', require('./admin.routes'));

// Therapist routes (therapist + admin)
router.use('/therapist', require('./therapist.routes'));

// Patient routes (patient + therapist + admin)
router.use('/patient', require('./patient.routes'));

// User routes (authenticated users)
router.use('/users', require('./user.routes'));

// Future route modules can be added here:
// Session routes (when implemented)
// router.use('/sessions', require('./session.routes'));

// Biometric data routes for encrypted file uploads
router.use('/biometric', require('./biometric.routes'));

// AI processing routes for speech therapy analysis
router.use('/ai', require('./ai.routes'));

// Exercise library routes (therapist)
router.use('/therapist/exercises', require('./exercises.routes'));

// Messaging routes (therapist)
router.use('/therapist/messages', require('./messages.routes'));

/**
 * v1 Catch-all Route
 */
router.use('*', (req, res) => {
    res.status(404).json({
        error: 'API endpoint not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
        version: 'v1',
        availableEndpoints: [
            'GET /api/v1/',
            'GET /api/v1/docs',
            'POST /api/v1/auth/register',
            'POST /api/v1/auth/login',
            'GET /api/v1/auth/profile',
            'GET /api/v1/admin/users (admin)',
            'GET /api/v1/admin/stats (admin)',
            'GET /api/v1/therapist/patients (therapist)',
            'POST /api/v1/therapist/sessions (therapist)',
            'GET /api/v1/patient/profile (patient)',
            'GET /api/v1/patient/sessions (patient)',
            'GET /api/v1/users/test',
            'POST /api/v1/ai/analyze/voice (patient/therapist)',
            'POST /api/v1/ai/analyze/facial (patient/therapist)',
            'POST /api/v1/ai/analyze/video (patient/therapist)',
            'GET /api/v1/ai/results/:id (owner/therapist/admin)',
            'PUT /api/v1/ai/results/:id/review (therapist)',
            'GET /api/v1/ai/training-data/summary (therapist/admin)'
        ],
        suggestion: 'Check the API documentation at /api/v1/docs'
    });
});

module.exports = router;