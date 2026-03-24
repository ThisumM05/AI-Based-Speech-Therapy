/**
 * Biometric Data Routes
 * Handles secure upload and retrieval of biometric data (audio, video, images)
 */

const express = require('express');
const router = express.Router();
const fs = require('fs').promises;

// Import middleware and services
const { authenticateToken, isPatient } = require('../../../middleware/auth');
const { validateBiometricData } = require('../../../middleware/validation');
const secureFileUpload = require('../../../services/secureFileUpload');
const { encryptVoiceData, encryptFaceData } = require('../../../utils/encryption');

/**
 * Apply authentication to all routes
 * All routes require valid JWT token
 */
router.use(authenticateToken);

/**
 * @route   POST /api/v1/biometric/upload
 * @desc    Upload encrypted biometric data file
 * @access  Patient, Therapist, Admin
 * @body    { session_id, data_type, metadata }
 * @files   biometricFile (single file upload)
 */
router.post('/upload',
    secureFileUpload.getUploadMiddleware('biometricFile', 1),
    async (req, res) => {
        let auditLogData = null;

        try {
            const { session_id, data_type, description } = req.body;
            const uploadedFile = req.file;

            // Validate required fields
            if (!session_id || !data_type || !uploadedFile) {
                return res.status(400).json({
                    error: 'Missing required fields',
                    message: 'session_id, data_type, and biometricFile are required',
                    timestamp: new Date().toISOString()
                });
            }

            // Validate data type
            if (!['audio', 'visual', 'sensor'].includes(data_type)) {
                return res.status(400).json({
                    error: 'Invalid data type',
                    message: 'data_type must be audio, visual, or sensor',
                    timestamp: new Date().toISOString()
                });
            }

            // Import models
            const { models } = require('../../../models');
            const { TherapySession, BiometricData, User, AuditLog } = models;

            // Verify session exists and user has access
            const session = await TherapySession.findByPk(session_id);
            if (!session) {
                return res.status(404).json({
                    error: 'Session not found',
                    message: 'The specified therapy session does not exist',
                    timestamp: new Date().toISOString()
                });
            }

            // Check permissions: patient can only upload to their own sessions
            if (req.user.role === 'patient' && session.patient_id !== req.user.id) {
                return res.status(403).json({
                    error: 'Access denied',
                    message: 'You can only upload data to your own therapy sessions',
                    timestamp: new Date().toISOString()
                });
            }

            // Therapist can only upload to sessions they conduct
            if (req.user.role === 'therapist' && session.therapist_id !== req.user.id) {
                return res.status(403).json({
                    error: 'Access denied',
                    message: 'You can only upload data to sessions you conduct',
                    timestamp: new Date().toISOString()
                });
            }

            // Validate file
            secureFileUpload.validateFile(uploadedFile);

            // Process and encrypt the uploaded file
            const processedFile = await secureFileUpload.processFileUpload(uploadedFile, {
                userId: req.user.id,
                sessionId: session_id,
                dataType: data_type,
                description: description || null,
                ipAddress: req.ip
            });

            // Create biometric data record
            const biometricData = await BiometricData.create({
                session_id: parseInt(session_id),
                data_type,
                encrypted_file_path: processedFile.encryptedFilename,
                file_size: processedFile.size,
                encrypted_file_size: processedFile.encryptedSize,
                original_filename: processedFile.originalName,
                mime_type: processedFile.mimeType,
                metadata: {
                    description: description || null,
                    uploadedBy: req.user.id,
                    uploadedByEmail: req.user.email,
                    processingTime: Date.now(),
                    encryption: 'AES-256-GCM',
                    ...processedFile.metadata
                }
            });

            // Prepare audit log data
            auditLogData = {
                user_id: req.user.id,
                action: 'BIOMETRIC_DATA_UPLOAD',
                ip_address: req.ip,
                details: {
                    biometricDataId: biometricData.id,
                    sessionId: session_id,
                    dataType: data_type,
                    originalFilename: processedFile.originalName,
                    fileSize: processedFile.size,
                    encryptedFilename: processedFile.encryptedFilename,
                    mimeType: processedFile.mimeType,
                    uploadTime: new Date().toISOString()
                }
            };

            // Log the upload action
            await AuditLog.create(auditLogData);

            console.log(`🔒 Biometric data uploaded and encrypted by ${req.user.email}: ${processedFile.originalName}`);

            res.status(201).json({
                message: 'Biometric data uploaded and encrypted successfully',
                data: {
                    id: biometricData.id,
                    session_id: session_id,
                    data_type: data_type,
                    original_filename: processedFile.originalName,
                    file_size: processedFile.size,
                    encrypted_file_size: processedFile.encryptedSize,
                    upload_date: biometricData.created_at,
                    encryption_status: 'AES-256-GCM Encrypted'
                },
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ Biometric data upload error:', error.message);

            // Log failed upload attempt
            if (auditLogData) {
                auditLogData.action = 'BIOMETRIC_DATA_UPLOAD_FAILED';
                auditLogData.details.error = error.message;

                try {
                    const { models } = require('../../../models');
                    await models.AuditLog.create(auditLogData);
                } catch (auditError) {
                    console.error('❌ Error logging failed upload:', auditError.message);
                }
            }

            if (error.message.includes('File type') || error.message.includes('File size')) {
                return res.status(400).json({
                    error: 'File validation failed',
                    message: error.message,
                    timestamp: new Date().toISOString()
                });
            }

            res.status(500).json({
                error: 'Upload failed',
                message: 'An error occurred while uploading and encrypting the biometric data',
                timestamp: new Date().toISOString()
            });
        }
    }
);

/**
 * @route   POST /api/v1/biometric/enroll
 * @desc    Standalone biometric enrollment – accepts audio and/or video files
 *          and encrypts them directly into the biometric_data table.
 *          Does not require a therapy session_id.
 * @access  Patient
 * @files   audio (optional webm), video (optional webm)
 */
router.post('/enroll',
    isPatient,
    secureFileUpload.getFieldsMiddleware([
        { name: 'audio', maxCount: 1 },
        { name: 'video', maxCount: 1 }
    ]),
    async (req, res) => {
        const tempPaths = [];
        try {
            const files = req.files || {};
            const audioFile = files.audio?.[0];
            const videoFile = files.video?.[0];
            const targetPhrase = (req.body?.target_phrase || '').trim() || null;

            if (!audioFile && !videoFile) {
                return res.status(400).json({
                    error: 'No files uploaded',
                    message: 'Please provide at least one file: audio or video.',
                    timestamp: new Date().toISOString()
                });
            }

            // Track temp files for cleanup
            if (audioFile) tempPaths.push(audioFile.path);
            if (videoFile) tempPaths.push(videoFile.path);

            const { models } = require('../../../models');
            const { BiometricData, AuditLog } = models;

            let encryptedVoice = null;
            let encryptedFace = null;
            const encryptionMeta = {};

            // Encrypt audio
            if (audioFile) {
                console.log(`🎙️  [biometric/enroll] Encrypting voice recording for user ${req.user.id} (${req.user.email}) — size: ${audioFile.size} bytes`);
                const buf = await fs.readFile(audioFile.path);
                const result = encryptVoiceData(buf);
                encryptedVoice = result.encryptedData;
                encryptionMeta.voice = result.metadata;
                console.log(`✅ [biometric/enroll] Voice encryption complete — algorithm: ${result.metadata.algorithm}`);
            }

            // Encrypt video
            if (videoFile) {
                console.log(`📹 [biometric/enroll] Encrypting video recording for user ${req.user.id} (${req.user.email}) — size: ${videoFile.size} bytes`);
                const buf = await fs.readFile(videoFile.path);
                const result = encryptFaceData(buf);
                encryptedFace = result.encryptedData;
                encryptionMeta.face = result.metadata;
                console.log(`✅ [biometric/enroll] Video encryption complete — algorithm: ${result.metadata.algorithm}`);
            }

            // Delete temp files
            for (const p of tempPaths) {
                try { await fs.unlink(p); } catch (_) { }
            }

            // Check for existing enrollment record for this user
            let record = await BiometricData.findOne({
                where: { user_id: req.user.id }
            });

            const isUpdate = !!record;

            if (record) {
                // Update existing record — reset to pending approval on re-upload
                if (encryptedVoice !== null) record.encrypted_voice = encryptedVoice;
                if (encryptedFace !== null) record.encrypted_face = encryptedFace;
                if (targetPhrase) record.target_phrase = targetPhrase;
                record.encryption_metadata = {
                    ...(record.encryption_metadata || {}),
                    ...encryptionMeta,
                    approval_status: 'pending',
                    approval_reset_at: new Date().toISOString(),
                    lastUpdated: new Date().toISOString()
                };
                await record.save();
                console.log(`\n📋 ─────────────────────────────────────────────────`);
                console.log(`✅ BIOMETRIC ENROLLMENT — UPDATE SUCCESSFUL`);
                console.log(`   Table          : biometric_data`);
                console.log(`   Record         : id=${record.id} (existing row updated)`);
                console.log(`   User           : id=${req.user.id}  email=${req.user.email}`);
                if (encryptedVoice !== null) console.log(`   Voice          : ✅ encrypted & saved`);
                if (encryptedFace !== null) console.log(`   Video          : ✅ encrypted & saved`);
                console.log(`   Approval Status: ⏳ PENDING (awaiting therapist approval)`);
                console.log(`   Time           : ${new Date().toISOString()}`);
                console.log(`────────────────────────────────────────────────────\n`);
            } else {
                // Create new record — starts as pending
                record = await BiometricData.create({
                    user_id: req.user.id,
                    encrypted_voice: encryptedVoice,
                    encrypted_face: encryptedFace,
                    target_phrase: targetPhrase,
                    encryption_metadata: {
                        ...encryptionMeta,
                        approval_status: 'pending',
                        uploadedBy: req.user.email,
                        createdAt: new Date().toISOString()
                    }
                });
                console.log(`\n📋 ─────────────────────────────────────────────────`);
                console.log(`✅ BIOMETRIC ENROLLMENT — INSERT SUCCESSFUL`);
                console.log(`   Table          : biometric_data`);
                console.log(`   Record         : id=${record.id} (new row created)`);
                console.log(`   User           : id=${req.user.id}  email=${req.user.email}`);
                if (encryptedVoice !== null) console.log(`   Voice          : ✅ encrypted & saved`);
                if (encryptedFace !== null) console.log(`   Video          : ✅ encrypted & saved`);
                console.log(`   Approval Status: ⏳ PENDING (awaiting therapist approval)`);
                console.log(`   Time           : ${new Date().toISOString()}`);
                console.log(`────────────────────────────────────────────────────\n`);
            }

            await AuditLog.create({
                user_id: req.user.id,
                action: 'BIOMETRIC_ENROLLMENT_UPLOAD',
                ip_address: req.ip,
                details: {
                    biometricDataId: record.id,
                    operation: isUpdate ? 'UPDATE' : 'INSERT',
                    hasVoice: !!encryptedVoice,
                    hasFace: !!encryptedFace,
                    uploadTime: new Date().toISOString()
                }
            });
            console.log(`📝 [audit_logs] Audit log written — action: BIOMETRIC_ENROLLMENT_UPLOAD, record id=${record.id}`);

            return res.status(201).json({
                message: 'Biometric data enrolled and encrypted successfully',
                data: {
                    id: record.id,
                    hasVoice: !!encryptedVoice,
                    hasFace: !!encryptedFace
                },
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            // Best-effort cleanup on error
            for (const p of tempPaths) {
                try { await fs.unlink(p); } catch (_) { }
            }
            console.error('❌ Biometric enrollment error:', error.message);
            return res.status(500).json({
                error: 'Enrollment failed',
                message: error.message,
                timestamp: new Date().toISOString()
            });
        }
    }
);

/**
 * @route   GET /api/v1/biometric/:id/download
 * @desc    Download and decrypt biometric data file
 * @access  Patient (own data), Therapist (assigned patients), Admin
 * @param   id - Biometric data ID
 */
router.get('/:id/download', async (req, res) => {
    try {
        const biometricId = parseInt(req.params.id);

        // Import models
        const { models } = require('../../../models');
        const { BiometricData, TherapySession, User, AuditLog } = models;

        // Get biometric data with session info
        const biometricData = await BiometricData.findByPk(biometricId, {
            include: [
                {
                    model: TherapySession,
                    as: 'session',
                    include: [
                        { model: User, as: 'patient', attributes: ['id', 'email'] },
                        { model: User, as: 'therapist', attributes: ['id', 'email'] }
                    ]
                }
            ]
        });

        if (!biometricData) {
            return res.status(404).json({
                error: 'Biometric data not found',
                message: 'The specified biometric data does not exist',
                timestamp: new Date().toISOString()
            });
        }

        // Check permissions
        const session = biometricData.session;
        let hasAccess = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (req.user.role === 'patient' && session.patient_id === req.user.id) {
            hasAccess = true;
        } else if (req.user.role === 'therapist' && session.therapist_id === req.user.id) {
            hasAccess = true;
        }

        if (!hasAccess) {
            return res.status(403).json({
                error: 'Access denied',
                message: 'You do not have permission to access this biometric data',
                timestamp: new Date().toISOString()
            });
        }

        // Decrypt and retrieve file
        const decryptedFile = await secureFileUpload.retrieveFile(biometricData.encrypted_file_path);

        // Log the download action
        await AuditLog.create({
            user_id: req.user.id,
            action: 'BIOMETRIC_DATA_DOWNLOAD',
            ip_address: req.ip,
            details: {
                biometricDataId: biometricId,
                sessionId: session.id,
                dataType: biometricData.data_type,
                originalFilename: biometricData.original_filename,
                downloadTime: new Date().toISOString(),
                accessedBy: req.user.email
            }
        });

        console.log(`🔓 Biometric data downloaded and decrypted by ${req.user.email}: ${biometricData.original_filename}`);

        // Set appropriate headers
        res.setHeader('Content-Type', biometricData.mime_type);
        res.setHeader('Content-Disposition', `attachment; filename="${biometricData.original_filename}"`);
        res.setHeader('Content-Length', decryptedFile.buffer.length);
        res.setHeader('X-Encryption-Status', 'Decrypted');

        // Send decrypted file
        res.send(decryptedFile.buffer);

    } catch (error) {
        console.error('❌ Biometric data download error:', error.message);

        // Log failed download attempt
        try {
            const { models } = require('../../../models');
            await models.AuditLog.create({
                user_id: req.user.id,
                action: 'BIOMETRIC_DATA_DOWNLOAD_FAILED',
                ip_address: req.ip,
                details: {
                    biometricDataId: req.params.id,
                    error: error.message,
                    attemptTime: new Date().toISOString()
                }
            });
        } catch (auditError) {
            console.error('❌ Error logging failed download:', auditError.message);
        }

        res.status(500).json({
            error: 'Download failed',
            message: 'An error occurred while retrieving and decrypting the biometric data',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   DELETE /api/v1/biometric/:id
 * @desc    Delete biometric data and encrypted file
 * @access  Admin, Therapist (own sessions), Patient (own data)
 * @param   id - Biometric data ID
 */
router.delete('/:id', async (req, res) => {
    try {
        const biometricId = parseInt(req.params.id);

        // Import models
        const { models } = require('../../../models');
        const { BiometricData, TherapySession, User, AuditLog } = models;

        // Get biometric data with session info
        const biometricData = await BiometricData.findByPk(biometricId, {
            include: [
                {
                    model: TherapySession,
                    as: 'session',
                    include: [
                        { model: User, as: 'patient', attributes: ['id', 'email'] },
                        { model: User, as: 'therapist', attributes: ['id', 'email'] }
                    ]
                }
            ]
        });

        if (!biometricData) {
            return res.status(404).json({
                error: 'Biometric data not found',
                message: 'The specified biometric data does not exist',
                timestamp: new Date().toISOString()
            });
        }

        // Check permissions
        const session = biometricData.session;
        let hasAccess = false;

        if (req.user.role === 'admin') {
            hasAccess = true;
        } else if (req.user.role === 'therapist' && session.therapist_id === req.user.id) {
            hasAccess = true;
        }

        if (!hasAccess) {
            return res.status(403).json({
                error: 'Access denied',
                message: 'You do not have permission to delete this biometric data',
                timestamp: new Date().toISOString()
            });
        }

        // Delete encrypted file
        await secureFileUpload.deleteFile(biometricData.encrypted_file_path);

        // Log deletion before removing database record
        await AuditLog.create({
            user_id: req.user.id,
            action: 'BIOMETRIC_DATA_DELETED',
            ip_address: req.ip,
            details: {
                biometricDataId: biometricId,
                sessionId: session.id,
                dataType: biometricData.data_type,
                originalFilename: biometricData.original_filename,
                encryptedFilename: biometricData.encrypted_file_path,
                deletedTime: new Date().toISOString(),
                deletedBy: req.user.email
            }
        });

        // Delete database record
        await BiometricData.destroy({ where: { id: biometricId } });

        console.log(`🗑️ Biometric data deleted by ${req.user.email}: ${biometricData.original_filename}`);

        res.json({
            message: 'Biometric data and encrypted file deleted successfully',
            data: {
                id: biometricId,
                original_filename: biometricData.original_filename,
                deleted_at: new Date().toISOString()
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Biometric data deletion error:', error.message);
        res.status(500).json({
            error: 'Deletion failed',
            message: 'An error occurred while deleting the biometric data',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/biometric/storage/stats
 * @desc    Get encrypted storage statistics (admin only)
 * @access  Admin
 */
router.get('/storage/stats', async (req, res) => {
    // Only allow admin access
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            error: 'Admin access required',
            message: 'This endpoint is restricted to administrators only',
            timestamp: new Date().toISOString()
        });
    }

    try {
        // Get storage statistics
        const storageStats = await secureFileUpload.getStorageStats();

        // Get database statistics
        const { models } = require('../../../models');
        const { BiometricData } = models;

        const dbStats = await BiometricData.findAndCountAll({
            attributes: [
                'data_type',
                [models.sequelize.fn('COUNT', models.sequelize.col('id')), 'count'],
                [models.sequelize.fn('SUM', models.sequelize.col('file_size')), 'totalSize']
            ],
            group: ['data_type']
        });

        res.json({
            message: 'Storage statistics retrieved successfully',
            data: {
                encryptedFiles: storageStats,
                databaseRecords: {
                    total: dbStats.count,
                    byType: dbStats.rows
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Storage stats error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve storage statistics',
            message: 'An error occurred while retrieving storage statistics',
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;