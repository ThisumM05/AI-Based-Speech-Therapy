/**
 * AI Processing Routes
 * Secure endpoints for AI-powered speech therapy analysis
 * Maintains encryption, RBAC, and comprehensive audit logging
 */

const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

// Middleware and services
const { authenticateToken, requireRole } = require('../../../middleware/auth');
const { logAIProcessingAccess, logSecurityEvent } = require('../../../middleware/auditLogger');
const aiProcessingService = require('../../../services/aiProcessingService');
const { encryptData } = require('../../../services/secureFileUpload');

// Database models
const { BiometricData, AITrainingData, AIProcessingResult, TherapySession, User } = require('../../../models');

// Configure multer for secure file uploads
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 50 * 1024 * 1024, // 50MB max file size
        files: 1
    },
    fileFilter: (req, file, cb) => {
        // Allow specific file types for speech therapy
        const allowedMimeTypes = [
            'audio/wav',
            'audio/mpeg',
            'audio/mp4',
            'image/jpeg',
            'image/png',
            'video/mp4',
            'video/webm'
        ];

        if (allowedMimeTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Unsupported file type for AI processing'));
        }
    }
});

/**
 * @route POST /api/ai/analyze/voice
 * @desc Analyze voice recording for speech therapy
 * @access Private (Patient, Therapist)
 */
router.post('/analyze/voice',
    authenticateToken,
    requireRole(['patient', 'therapist']),
    upload.single('voiceRecording'),
    async (req, res) => {
        try {
            const { session_id, analysis_type } = req.body;
            const userId = req.user.id;

            // Validate required fields
            if (!req.file || !session_id) {
                await logSecurityEvent(
                    'INVALID_AI_REQUEST',
                    req,
                    {
                        userId,
                        reason: 'Missing required fields for voice analysis',
                        session_id,
                        has_file: !!req.file,
                        severity: 'LOW'
                    }
                );
                return res.status(400).json({
                    error: 'Voice recording and session ID are required'
                });
            }

            // Encrypt the uploaded file
            const encryptedData = await encryptData(req.file.buffer);

            // Store encrypted biometric data
            const biometricRecord = await BiometricData.create({
                patient_id: userId,
                therapist_id: req.user.role === 'therapist' ? userId : null,
                session_id,
                data_type: 'voice_recording',
                encrypted_data: encryptedData.encryptedData,
                encryption_key_id: encryptedData.encryptionKeyId,
                file_size: req.file.size,
                mime_type: req.file.mimetype,
                processing_status: 'pending'
            });

            // Log AI processing initiation
            await logAIProcessingAccess(
                'VOICE_ANALYSIS',
                req,
                {
                    session_id,
                    biometric_id: biometricRecord.id,
                    analysis_type,
                    file_size: req.file.size,
                    action: 'analysis_start'
                }
            );

            // Process with AI service (maintains security principles)
            const analysisResult = await aiProcessingService.processSecurely(
                encryptedData,
                'voice_recording',
                userId,
                session_id
            );

            // Store processing results
            const processingResult = await AIProcessingResult.create({
                biometric_data_id: biometricRecord.id,
                user_id: userId,
                session_id,
                processing_type: 'voice_analysis',
                analysis_results: analysisResult.analysis_results,
                confidence_score: analysisResult.analysis_results.confidence || 0,
                feedback_message: JSON.stringify(analysisResult.feedback),
                processing_time_ms: analysisResult.processing_metadata.processing_time,
                model_version: analysisResult.processing_metadata.model_version,
                requires_therapist_review: analysisResult.analysis_results.confidence < 0.7
            });

            // Update biometric data status
            await biometricRecord.update({
                processing_status: 'completed',
                ai_analysis_id: processingResult.id
            });

            // Create training data entry (metadata only)
            await AITrainingData.create({
                biometric_data_id: biometricRecord.id,
                training_type: 'speech_recognition',
                data_category: analysis_type || 'general_speech',
                quality_score: analysisResult.analysis_results.confidence || 0,
                annotations: JSON.stringify({
                    speech_metrics: analysisResult.analysis_results.results,
                    feedback_generated: analysisResult.feedback
                }),
                validation_status: 'pending',
                created_by: userId
            });

            res.json({
                success: true,
                analysis_id: processingResult.id,
                results: {
                    overall_score: analysisResult.feedback.overall_score,
                    confidence: analysisResult.analysis_results.confidence,
                    recommendations: analysisResult.feedback.recommendations,
                    areas_for_improvement: analysisResult.feedback.areas_for_improvement,
                    achievements: analysisResult.feedback.achievements,
                    next_session_focus: analysisResult.feedback.next_session_focus
                },
                processing_metadata: {
                    processing_time: analysisResult.processing_metadata.processing_time,
                    model_version: analysisResult.processing_metadata.model_version,
                    requires_review: processingResult.requires_therapist_review
                }
            });

        } catch (error) {
            await logSecurityEvent(
                'AI_PROCESSING_ERROR',
                req,
                {
                    userId: req.user?.id,
                    processingType: 'voice_analysis',
                    session_id: req.body.session_id,
                    error: error.message,
                    stack: error.stack,
                    severity: 'MEDIUM'
                }
            );

            res.status(500).json({
                error: 'Voice analysis failed',
                message: 'An error occurred during AI processing'
            });
        }
    }
);

/**
 * @route POST /api/ai/analyze/facial
 * @desc Analyze facial image for speech therapy
 * @access Private (Patient, Therapist)
 */
router.post('/analyze/facial',
    authenticateToken,
    requireRole(['patient', 'therapist']),
    upload.single('facialImage'),
    async (req, res) => {
        try {
            const { session_id, analysis_type } = req.body;
            const userId = req.user.id;

            if (!req.file || !session_id) {
                await logSecurityEvent(
                    'INVALID_AI_REQUEST',
                    req,
                    {
                        userId,
                        reason: 'Missing required fields for facial analysis',
                        session_id,
                        has_file: !!req.file,
                        severity: 'LOW'
                    }
                );
                return res.status(400).json({
                    error: 'Facial image and session ID are required'
                });
            }

            // Encrypt the uploaded image
            const encryptedData = await encryptData(req.file.buffer);

            // Store encrypted biometric data
            const biometricRecord = await BiometricData.create({
                patient_id: userId,
                therapist_id: req.user.role === 'therapist' ? userId : null,
                session_id,
                data_type: 'facial_image',
                encrypted_data: encryptedData.encryptedData,
                encryption_key_id: encryptedData.encryptionKeyId,
                file_size: req.file.size,
                mime_type: req.file.mimetype,
                processing_status: 'pending'
            });

            await logAIProcessingAccess(
                'FACIAL_ANALYSIS',
                req,
                {
                    session_id,
                    biometric_id: biometricRecord.id,
                    analysis_type,
                    file_size: req.file.size,
                    action: 'analysis_start'
                }
            );

            // Process with AI service
            const analysisResult = await aiProcessingService.processSecurely(
                encryptedData,
                'facial_image',
                userId,
                session_id
            );

            // Store processing results
            const processingResult = await AIProcessingResult.create({
                biometric_data_id: biometricRecord.id,
                user_id: userId,
                session_id,
                processing_type: 'facial_analysis',
                analysis_results: analysisResult.analysis_results,
                confidence_score: analysisResult.analysis_results.confidence || 0,
                feedback_message: JSON.stringify(analysisResult.feedback),
                processing_time_ms: analysisResult.processing_metadata.processing_time,
                model_version: analysisResult.processing_metadata.model_version,
                requires_therapist_review: analysisResult.analysis_results.confidence < 0.7
            });

            // Update biometric data status
            await biometricRecord.update({
                processing_status: 'completed',
                ai_analysis_id: processingResult.id
            });

            // Create training data entry
            await AITrainingData.create({
                biometric_data_id: biometricRecord.id,
                training_type: 'facial_expression',
                data_category: analysis_type || 'lip_movement',
                quality_score: analysisResult.analysis_results.confidence || 0,
                annotations: JSON.stringify({
                    facial_metrics: analysisResult.analysis_results.results,
                    feedback_generated: analysisResult.feedback
                }),
                validation_status: 'pending',
                created_by: userId
            });

            res.json({
                success: true,
                analysis_id: processingResult.id,
                results: {
                    overall_score: analysisResult.feedback.overall_score,
                    confidence: analysisResult.analysis_results.confidence,
                    faces_detected: analysisResult.analysis_results.results.faces_detected,
                    lip_analysis: analysisResult.analysis_results.results.lip_analysis,
                    recommendations: analysisResult.feedback.recommendations,
                    achievements: analysisResult.feedback.achievements
                },
                processing_metadata: {
                    processing_time: analysisResult.processing_metadata.processing_time,
                    model_version: analysisResult.processing_metadata.model_version,
                    requires_review: processingResult.requires_therapist_review
                }
            });

        } catch (error) {
            await logSecurityEvent(
                'AI_PROCESSING_ERROR',
                req,
                {
                    userId: req.user?.id,
                    processingType: 'facial_analysis',
                    session_id: req.body.session_id,
                    error: error.message,
                    severity: 'MEDIUM'
                }
            );

            res.status(500).json({
                error: 'Facial analysis failed',
                message: 'An error occurred during AI processing'
            });
        }
    }
);

/**
 * @route POST /api/ai/analyze/video
 * @desc Analyze video session for comprehensive speech therapy feedback
 * @access Private (Patient, Therapist)
 */
router.post('/analyze/video',
    authenticateToken,
    requireRole(['patient', 'therapist']),
    upload.single('videoSession'),
    async (req, res) => {
        try {
            const { session_id, analysis_type } = req.body;
            const userId = req.user.id;

            if (!req.file || !session_id) {
                return res.status(400).json({
                    error: 'Video session and session ID are required'
                });
            }

            // Encrypt the uploaded video
            const encryptedData = await encryptData(req.file.buffer);

            // Store encrypted biometric data
            const biometricRecord = await BiometricData.create({
                patient_id: userId,
                therapist_id: req.user.role === 'therapist' ? userId : null,
                session_id,
                data_type: 'video_session',
                encrypted_data: encryptedData.encryptedData,
                encryption_key_id: encryptedData.encryptionKeyId,
                file_size: req.file.size,
                mime_type: req.file.mimetype,
                processing_status: 'pending'
            });

            await logAIProcessingAccess(
                'VIDEO_ANALYSIS',
                req,
                {
                    session_id,
                    biometric_id: biometricRecord.id,
                    analysis_type,
                    file_size: req.file.size,
                    action: 'analysis_start'
                }
            );

            // Process with AI service
            const analysisResult = await aiProcessingService.processSecurely(
                encryptedData,
                'video_session',
                userId,
                session_id
            );

            // Store comprehensive results
            const processingResult = await AIProcessingResult.create({
                biometric_data_id: biometricRecord.id,
                user_id: userId,
                session_id,
                processing_type: 'video_analysis',
                analysis_results: analysisResult.analysis_results,
                confidence_score: analysisResult.analysis_results.confidence || 0,
                feedback_message: JSON.stringify(analysisResult.feedback),
                processing_time_ms: analysisResult.processing_metadata.processing_time,
                model_version: analysisResult.processing_metadata.model_version,
                requires_therapist_review: true // Videos always require review
            });

            await biometricRecord.update({
                processing_status: 'completed',
                ai_analysis_id: processingResult.id
            });

            res.json({
                success: true,
                analysis_id: processingResult.id,
                results: {
                    overall_score: analysisResult.feedback.overall_score,
                    confidence: analysisResult.analysis_results.confidence,
                    frame_count: analysisResult.analysis_results.results.frame_count,
                    speech_analysis: analysisResult.analysis_results.results.speech_analysis,
                    facial_progression: analysisResult.analysis_results.results.facial_progression.length,
                    recommendations: analysisResult.feedback.recommendations,
                    progress_indicators: analysisResult.feedback.progress_indicators
                },
                processing_metadata: {
                    processing_time: analysisResult.processing_metadata.processing_time,
                    model_version: analysisResult.processing_metadata.model_version,
                    requires_review: true
                }
            });

        } catch (error) {
            await logSecurityEvent(
                'AI_PROCESSING_ERROR',
                req,
                {
                    userId: req.user?.id,
                    processingType: 'video_analysis',
                    session_id: req.body.session_id,
                    error: error.message,
                    severity: 'MEDIUM'
                }
            );

            res.status(500).json({
                error: 'Video analysis failed',
                message: 'An error occurred during AI processing'
            });
        }
    }
);

/**
 * @route GET /api/ai/results/:analysisId
 * @desc Get AI analysis results
 * @access Private (Owner, Therapist)
 */
router.get('/results/:analysisId',
    authenticateToken,
    async (req, res) => {
        try {
            const { analysisId } = req.params;
            const userId = req.user.id;
            const userRole = req.user.role;

            const result = await AIProcessingResult.findOne({
                where: { id: analysisId },
                include: [
                    {
                        model: BiometricData,
                        include: [
                            { model: User, as: 'Patient', attributes: ['id', 'email', 'full_name'] },
                            { model: User, as: 'Therapist', attributes: ['id', 'email', 'full_name'] }
                        ]
                    }
                ]
            });

            if (!result) {
                return res.status(404).json({ error: 'Analysis result not found' });
            }

            // Check access permissions
            const hasAccess =
                result.user_id === userId || // Owner
                userRole === 'therapist' || // Therapist can view all
                userRole === 'admin'; // Admin can view all

            if (!hasAccess) {
                await logSecurityEvent(
                    'UNAUTHORIZED_ACCESS',
                    req,
                    {
                        userId,
                        resource: 'ai_analysis_result',
                        analysis_id: analysisId,
                        requested_by: userId,
                        severity: 'HIGH'
                    }
                );
                return res.status(403).json({ error: 'Access denied' });
            }

            res.json({
                success: true,
                result: {
                    id: result.id,
                    processing_type: result.processing_type,
                    analysis_results: result.analysis_results,
                    confidence_score: result.confidence_score,
                    feedback_message: JSON.parse(result.feedback_message),
                    processing_time_ms: result.processing_time_ms,
                    model_version: result.model_version,
                    requires_therapist_review: result.requires_therapist_review,
                    therapist_reviewed: result.therapist_reviewed,
                    created_at: result.created_at,
                    patient: result.BiometricDatum?.Patient,
                    therapist: result.BiometricDatum?.Therapist
                }
            });

        } catch (error) {
            await logSecurityEvent(
                'AI_RESULT_ERROR',
                req,
                {
                    userId: req.user?.id,
                    action: 'result_retrieval',
                    error: error.message,
                    severity: 'MEDIUM'
                }
            );

            res.status(500).json({
                error: 'Failed to retrieve analysis results'
            });
        }
    }
);

/**
 * @route PUT /api/ai/results/:analysisId/review
 * @desc Therapist review of AI analysis results
 * @access Private (Therapist only)
 */
router.put('/results/:analysisId/review',
    authenticateToken,
    requireRole(['therapist']),
    async (req, res) => {
        try {
            const { analysisId } = req.params;
            const { review_notes, approved, feedback_modifications } = req.body;
            const therapistId = req.user.id;

            const result = await AIProcessingResult.findByPk(analysisId);
            if (!result) {
                return res.status(404).json({ error: 'Analysis result not found' });
            }

            // Update review status
            await result.update({
                therapist_reviewed: true,
                therapist_review_date: new Date(),
                therapist_notes: review_notes,
                therapist_approved: approved
            });

            await logAIProcessingAccess(
                'THERAPIST_REVIEW',
                req,
                {
                    analysis_id: analysisId,
                    approved,
                    has_modifications: !!feedback_modifications
                }
            );

            res.json({
                success: true,
                message: 'Analysis review completed',
                review_status: {
                    reviewed: true,
                    approved,
                    reviewed_by: therapistId,
                    review_date: result.therapist_review_date
                }
            });

        } catch (error) {
            res.status(500).json({
                error: 'Failed to update review status'
            });
        }
    }
);

/**
 * @route GET /api/ai/training-data/summary
 * @desc Get AI training data summary for model improvement
 * @access Private (Therapist, Admin)
 */
router.get('/training-data/summary',
    authenticateToken,
    requireRole(['therapist', 'admin']),
    async (req, res) => {
        try {
            const { training_type, data_category } = req.query;

            const whereClause = {};
            if (training_type) whereClause.training_type = training_type;
            if (data_category) whereClause.data_category = data_category;

            const trainingData = await AITrainingData.findAll({
                where: whereClause,
                include: [
                    {
                        model: BiometricData,
                        attributes: ['data_type', 'file_size', 'created_at']
                    }
                ],
                order: [['created_at', 'DESC']]
            });

            // Generate summary statistics
            const summary = {
                total_samples: trainingData.length,
                by_type: {},
                by_category: {},
                quality_distribution: {
                    high: 0, // > 0.8
                    medium: 0, // 0.5 - 0.8
                    low: 0 // < 0.5
                },
                validation_status: {
                    validated: 0,
                    pending: 0,
                    rejected: 0
                }
            };

            trainingData.forEach(data => {
                // Count by type
                summary.by_type[data.training_type] = (summary.by_type[data.training_type] || 0) + 1;

                // Count by category
                summary.by_category[data.data_category] = (summary.by_category[data.data_category] || 0) + 1;

                // Quality distribution
                const quality = parseFloat(data.quality_score) || 0;
                if (quality > 0.8) summary.quality_distribution.high++;
                else if (quality >= 0.5) summary.quality_distribution.medium++;
                else summary.quality_distribution.low++;

                // Validation status
                summary.validation_status[data.validation_status]++;
            });

            res.json({
                success: true,
                summary,
                recent_entries: trainingData.slice(0, 10).map(data => ({
                    id: data.id,
                    training_type: data.training_type,
                    data_category: data.data_category,
                    quality_score: data.quality_score,
                    validation_status: data.validation_status,
                    created_at: data.created_at
                }))
            });

        } catch (error) {
            res.status(500).json({
                error: 'Failed to retrieve training data summary'
            });
        }
    }
);

module.exports = router;