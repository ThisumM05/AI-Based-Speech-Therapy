/**
 * Patient Routes
 * Endpoints for patient users to access their own data
 */

const express = require('express');
const router = express.Router();

// Import middleware
const { authenticateToken, isPatient, requireSelfOrAdmin } = require('../../../middleware/auth');
const { validateUserId, validatePagination } = require('../../../middleware/validation');

/**
 * Apply patient authentication to all routes in this router
 * All routes require valid JWT token AND patient role (therapists and admins also allowed for management)
 */
router.use(authenticateToken, isPatient);

/**
 * @route   GET /api/v1/patient/profile
 * @desc    Get patient's own profile
 * @access  Patient, Therapist, Admin
 */
router.get('/profile', async (req, res) => {
    try {
        // Import models
        const { models } = require('../../../models');
        const { User, TherapySession } = models;

        const patientId = req.user.id;

        // Get patient profile with session summary
        const patient = await User.findByPk(patientId, {
            attributes: ['id', 'full_name', 'email', 'created_at', 'updated_at'],
            include: [
                {
                    model: TherapySession,
                    as: 'patientSessions',
                    attributes: ['id', 'session_type', 'status', 'created_at'],
                    include: [
                        {
                            model: User,
                            as: 'therapist',
                            attributes: ['id', 'full_name', 'email']
                        }
                    ],
                    order: [['created_at', 'DESC']],
                    limit: 5
                }
            ]
        });

        if (!patient) {
            return res.status(404).json({
                error: 'Profile not found',
                message: 'Patient profile could not be found',
                timestamp: new Date().toISOString()
            });
        }

        // Get session statistics (simplified schema: uses user_id, no status column)
        const totalSessions = await TherapySession.count({
            where: { user_id: patientId }
        });

        const completedSessions = totalSessions; // status column not present in simplified schema

        res.json({
            message: 'Patient profile retrieved successfully',
            data: {
                patient: {
                    ...patient.toJSON(),
                    statistics: {
                        totalSessions,
                        completedSessions,
                        activeSessions: totalSessions - completedSessions
                    }
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get profile error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve profile',
            message: 'An error occurred while retrieving patient profile',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/therapy-sessions
 * @desc    Get patient's therapy sessions (simplified schema: user_id, ai_score, therapist_notes, created_at)
 * @access  Patient
 */
router.get('/therapy-sessions', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { TherapySession } = models;

        const patientId = req.user.id;

        // Fetch all therapy sessions for this patient
        const sessions = await TherapySession.findAll({
            where: { user_id: patientId },
            attributes: ['id', 'user_id', 'ai_score', 'therapist_notes', 'created_at'],
            order: [['created_at', 'DESC']]
        });

        res.json({
            message: 'Therapy sessions retrieved successfully',
            data: sessions,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get therapy sessions error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve therapy sessions',
            message: 'An error occurred while retrieving therapy sessions',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/sessions
 * @desc    Get patient's own therapy sessions (simplified schema)
 * @access  Patient, Therapist, Admin
 * @query   page, limit
 */
router.get('/sessions', validatePagination, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 10
        } = req.query;

        const offset = (page - 1) * limit;
        const patientId = req.user.id;

        // Import models
        const { models } = require('../../../models');
        const { TherapySession } = models;

        // Query using simplified schema (user_id, ai_score, therapist_notes, created_at)
        const { count, rows: sessions } = await TherapySession.findAndCountAll({
            where: { user_id: patientId },
            attributes: ['id', 'user_id', 'ai_score', 'therapist_notes', 'created_at'],
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset: offset
        });

        const totalPages = Math.ceil(count / limit);

        res.json({
            message: 'Patient sessions retrieved successfully',
            data: sessions,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalSessions: count,
                sessionsPerPage: parseInt(limit)
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get sessions error:', error.message);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            error: 'Failed to retrieve sessions',
            message: 'An error occurred while retrieving therapy sessions',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/sessions/:sessionId
 * @desc    Get specific session details (patient can only access their own)
 * @access  Patient, Therapist, Admin
 * @param   sessionId - Session ID
 */
router.get('/sessions/:sessionId', async (req, res) => {
    try {
        const sessionId = parseInt(req.params.sessionId);
        const patientId = req.user.id;

        // Import models
        const { models } = require('../../../models');
        const { TherapySession, User, BiometricData } = models;

        // Get session (ensure it belongs to this patient unless user is therapist/admin)
        // TherapySession simplified schema: user_id, ai_score, therapist_notes, created_at
        const whereClause = { id: sessionId };
        if (req.user.role === 'patient') {
            whereClause.user_id = patientId;
        }

        const session = await TherapySession.findOne({
            where: whereClause,
            attributes: ['id', 'user_id', 'ai_score', 'therapist_notes', 'created_at']
        });

        if (!session) {
            return res.status(404).json({
                error: 'Session not found',
                message: 'The specified session does not exist or you do not have access to it',
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            message: 'Session details retrieved successfully',
            data: { session },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get session error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve session',
            message: 'An error occurred while retrieving session details',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/biometric-data
 * @desc    Get patient's own biometric enrollment record
 * @access  Patient, Therapist, Admin
 */
router.get('/biometric-data', async (req, res) => {
    try {
        const patientId = req.user.id;

        const { models } = require('../../../models');
        const { BiometricData } = models;

        const record = await BiometricData.findOne({
            where: { user_id: patientId },
            attributes: ['id', 'user_id', 'encryption_metadata', 'uploaded_at']
        });

        if (!record) {
            return res.json({
                message: 'No biometric data found',
                data: { biometricData: null },
                timestamp: new Date().toISOString()
            });
        }

        const meta = record.encryption_metadata || {};

        res.json({
            message: 'Biometric data retrieved successfully',
            data: {
                biometricData: {
                    id: record.id,
                    hasVoice: !!(meta.voice),
                    hasFace: !!(meta.face),
                    uploadedAt: record.uploaded_at,
                    metadata: meta
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get biometric data error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve biometric data',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   PUT /api/v1/patient/profile
 * @desc    Update patient's own profile (limited fields)
 * @access  Patient, Therapist, Admin
 * @body    { full_name, email }
 */
router.put('/profile', async (req, res) => {
    try {
        const { full_name, email } = req.body;
        const patientId = req.user.id;

        // Import models
        const { models } = require('../../../models');
        const { User } = models;

        // Build update data (only allow certain fields)
        const updateData = {};
        if (full_name) updateData.full_name = full_name.trim();
        if (email) {
            // Check if email is already taken by another user
            const existingUser = await User.findOne({
                where: {
                    email: email.toLowerCase().trim(),
                    id: { [models.Sequelize.Op.ne]: patientId }
                }
            });

            if (existingUser) {
                return res.status(409).json({
                    error: 'Email already taken',
                    message: 'This email address is already in use by another account',
                    timestamp: new Date().toISOString()
                });
            }

            updateData.email = email.toLowerCase().trim();
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                error: 'No update data provided',
                message: 'Please provide at least one field to update',
                timestamp: new Date().toISOString()
            });
        }

        // Update patient profile
        await User.update(updateData, { where: { id: patientId } });

        // Get updated profile
        const updatedPatient = await User.findByPk(patientId, {
            attributes: ['id', 'full_name', 'email', 'created_at', 'updated_at']
        });

        console.log(`✅ Patient ${req.user.email} updated their profile`);

        res.json({
            message: 'Profile updated successfully',
            data: { patient: updatedPatient },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient update profile error:', error.message);
        res.status(500).json({
            error: 'Failed to update profile',
            message: 'An error occurred while updating profile',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/therapists
 * @desc    Get patient's assigned therapists
 * @access  Patient, Therapist, Admin
 */
router.get('/therapists', async (req, res) => {
    try {
        const patientId = req.user.id;

        // Import models
        const { models } = require('../../../models');
        const { User, TherapySession } = models;

        // Simplified schema: TherapySession only has user_id (not therapist_id).
        // Return assigned therapists via PatientTherapistAssignment if available.
        let therapists = [];
        try {
            const { PatientTherapistAssignment } = models;
            if (PatientTherapistAssignment) {
                const assignments = await PatientTherapistAssignment.findAll({
                    where: { patient_id: patientId, is_active: true },
                    include: [{ model: User, as: 'therapist', attributes: ['id', 'full_name', 'email'] }]
                });
                therapists = assignments.map(a => a.therapist);
            }
        } catch (_) {
            // table may not exist yet – return empty array
        }

        res.json({
            message: 'Assigned therapists retrieved successfully',
            data: { therapists },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Patient get therapists error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve therapists',
            message: 'An error occurred while retrieving assigned therapists',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/patient/messages
 * @desc    Get messages sent TO this patient by their therapist (newest first, limit 20)
 * @access  Patient
 */
router.get('/messages', async (req, res) => {
    try {
        const patientId = req.user.id;
        const { models } = require('../../../models');
        const { Message, User } = models;

        if (!Message) {
            console.warn('\u26a0\ufe0f  Message model not loaded — returning empty array');
            return res.json({ success: true, data: [] });
        }

        const messages = await Message.findAll({
            where: { to_id: patientId },
            order: [['created_at', 'DESC']],
            limit: 20,
            attributes: ['id', 'from_id', 'from_role', 'body', 'message_type', 'exercise_name', 'created_at'],
        });

        console.log(`\u2709\ufe0f  /patient/messages → patientId=${patientId} found=${messages.length}`);

        let data = [];
        if (messages.length > 0) {
            // Attach sender name
            const senderIds = [...new Set(messages.map(m => m.from_id))];
            const senders = await User.findAll({
                where: { id: senderIds },
                attributes: ['id', 'full_name'],
            });
            const senderMap = {};
            senders.forEach(u => { senderMap[u.id] = u.full_name; });

            data = messages.map(m => ({
                id: m.id,
                from_name: senderMap[m.from_id] || 'Therapist',
                from_role: m.from_role,
                body: m.body,
                message_type: m.message_type,
                exercise_name: m.exercise_name || null,
                created_at: m.created_at,
            }));
        }

        res.json({ success: true, data });
    } catch (error) {
        console.error('\u274c Patient get messages error:', error.message, error.stack);
        res.status(500).json({ success: false, error: 'Failed to load messages', detail: error.message });
    }
});

module.exports = router;