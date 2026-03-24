/**
 * Therapist Routes
 * Endpoints restricted to therapist users (and admins)
 */

const express = require('express');
const router = express.Router();

// Import middleware
const { authenticateToken, isTherapist, canAccessPatientData } = require('../../../middleware/auth');
const { validateUserId, validatePagination } = require('../../../middleware/validation');
const { decryptVoiceData, decryptFaceData } = require('../../../utils/encryption');

/**
 * Apply therapist authentication to all routes in this router
 * All routes require valid JWT token AND therapist role (or admin)
 */
router.use(authenticateToken, isTherapist);

/**
 * @route   GET /api/v1/therapist/patients
 * @desc    Get assigned patients for the therapist (with access control)
 * @access  Therapist, Admin
 * @query   page, limit, sortBy, sortOrder
 */
router.get('/patients', validatePagination, async (req, res) => {
    try {
        const { page = 1, limit = 100, sortBy = 'full_name', sortOrder = 'ASC' } = req.query;
        const offset = (page - 1) * limit;

        // Import models
        const { models } = require('../../../models');
        const { User, PatientTherapistAssignment } = models;

        // If admin, show all patients; if therapist, show only assigned patients
        let whereClause = { role: 'patient' };
        let includeAssignments = [];

        if (req.user.role === 'therapist') {
            // Get only patients assigned to this therapist
            const assignments = await PatientTherapistAssignment.findAll({
                where: { therapist_id: req.user.id },
                attributes: ['patient_id']
            });

            const assignedPatientIds = assignments.map(a => a.patient_id);

            // FOR TESTING: If no assignments, show ALL patients
            if (assignedPatientIds.length === 0) {
                console.log('⚠️ [therapist/patients] No patient assignments found. Showing ALL patients (testing mode).');
                // Don't filter by ID - show all patients
            } else {
                whereClause.id = assignedPatientIds;
            }
        }

        // Get patients
        const { count, rows: patients } = await User.findAndCountAll({
            where: whereClause,
            attributes: ['id', 'full_name', 'email', 'created_at', 'updated_at'],
            order: [[sortBy, sortOrder]],
            limit: parseInt(limit),
            offset: offset
        });

        const totalPages = Math.ceil(count / limit);

        res.json({
            message: 'Patients retrieved successfully',
            data: {
                patients,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages,
                    totalPatients: count,
                    patientsPerPage: parseInt(limit)
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Therapist get patients error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve patients',
            message: 'An error occurred while retrieving patients',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/therapist/patients/:patientId
 * @desc    Get specific patient details with sessions (simplified schema)
 * @access  Therapist, Admin
 * @param   patientId - Patient ID
 */
router.get('/patients/:patientId', async (req, res) => {
    try {
        const patientId = parseInt(req.params.patientId);

        // Import models
        const { models } = require('../../../models');
        const { User, TherapySession } = models;

        // Get patient details
        const patient = await User.findOne({
            where: {
                id: patientId,
                role: 'patient'
            },
            attributes: ['id', 'full_name', 'email', 'created_at', 'updated_at']
        });

        if (!patient) {
            return res.status(404).json({
                error: 'Patient not found',
                message: 'The specified patient does not exist',
                timestamp: new Date().toISOString()
            });
        }

        // Get patient's sessions
        const sessions = await TherapySession.findAll({
            where: { user_id: patientId },
            order: [['created_at', 'DESC']],
            limit: 50
        });

        res.json({
            message: 'Patient details retrieved successfully',
            data: {
                patient: {
                    ...patient.toJSON(),
                    sessions,
                    sessionCount: sessions.length
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Therapist get patient error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve patient',
            message: 'An error occurred while retrieving patient details',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   POST /api/v1/therapist/sessions
 * @desc    Create new therapy session (simplified schema)
 * @access  Therapist, Admin
 * @body    { user_id, ai_score, therapist_notes }
 */
router.post('/sessions', async (req, res) => {
    try {
        const { user_id, ai_score = 0, therapist_notes = '' } = req.body;

        // Validate required fields
        if (!user_id) {
            return res.status(400).json({
                error: 'Missing required fields',
                message: 'user_id is required',
                timestamp: new Date().toISOString()
            });
        }

        // Import models
        const { models } = require('../../../models');
        const { TherapySession, User } = models;

        // Verify patient exists
        const patient = await User.findOne({
            where: {
                id: user_id,
                role: 'patient'
            }
        });

        if (!patient) {
            return res.status(404).json({
                error: 'Patient not found',
                message: 'The specified patient does not exist',
                timestamp: new Date().toISOString()
            });
        }

        // Add therapist name to notes
        const notesWithTherapist = `[Therapist: ${req.user.full_name}] ${therapist_notes}`;

        // Create therapy session
        const newSession = await TherapySession.create({
            user_id,
            ai_score,
            therapist_notes: notesWithTherapist
        });

        console.log(`✅ Therapist ${req.user.email} created session for patient ${patient.email}`);

        res.status(201).json({
            message: 'Therapy session created successfully',
            data: { session: newSession },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Therapist create session error:', error.message);
        res.status(500).json({
            error: 'Failed to create session',
            message: 'An error occurred while creating therapy session',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/therapist/sessions
 * @desc    Get all therapy sessions with patient info (simplified schema)
 * @access  Therapist, Admin
 * @query   page, limit, user_id
 */
router.get('/sessions', validatePagination, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 200,
            user_id
        } = req.query;

        const offset = (page - 1) * limit;

        // Import models
        const { models } = require('../../../models');
        const { TherapySession, User, PatientTherapistAssignment } = models;

        // Build where clause — filter to assigned patients when role is therapist
        const whereClause = {};
        if (user_id) {
            whereClause.user_id = parseInt(user_id);
        } else if (req.user.role === 'therapist') {
            const assignments = await PatientTherapistAssignment.findAll({
                where: { therapist_id: req.user.id },
                attributes: ['patient_id']
            });
            const assignedIds = assignments.map(a => a.patient_id);
            if (assignedIds.length === 0) {
                return res.json({
                    message: 'No sessions found — no patients assigned',
                    data: { sessions: [], pagination: { currentPage: 1, totalPages: 0, totalSessions: 0 } },
                    timestamp: new Date().toISOString()
                });
            }
            whereClause.user_id = assignedIds;
        }

        // Get sessions — use no alias since TherapySession.belongsTo(User) has no 'as'
        const { count, rows: sessions } = await TherapySession.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    attributes: ['id', 'full_name', 'email', 'role']
                }
            ],
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset: offset
        });

        const totalPages = Math.ceil(count / limit);

        res.json({
            message: 'Therapy sessions retrieved successfully',
            data: {
                sessions,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages,
                    totalSessions: count,
                    sessionsPerPage: parseInt(limit)
                }
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Therapist get sessions error:', error.message);
        res.status(500).json({
            error: 'Failed to retrieve sessions',
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   PUT /api/v1/therapist/sessions/:sessionId
 * @desc    Update therapy session (simplified schema)
 * @access  Therapist, Admin
 * @param   sessionId - Session ID
 * @body    { ai_score, therapist_notes }
 */
router.put('/sessions/:sessionId', async (req, res) => {
    try {
        const sessionId = parseInt(req.params.sessionId);
        const { ai_score, therapist_notes } = req.body;

        // Import models
        const { models } = require('../../../models');
        const { TherapySession } = models;

        // Find session
        const session = await TherapySession.findByPk(sessionId);

        if (!session) {
            return res.status(404).json({
                error: 'Session not found',
                message: 'The specified session does not exist',
                timestamp: new Date().toISOString()
            });
        }

        // Build update data
        const updateData = {};
        if (ai_score !== undefined) updateData.ai_score = parseFloat(ai_score);
        if (therapist_notes !== undefined) {
            // Preserve or add therapist name tag
            const notesWithTherapist = therapist_notes.includes('[Therapist:')
                ? therapist_notes
                : `[Therapist: ${req.user.full_name}] ${therapist_notes}`;
            updateData.therapist_notes = notesWithTherapist;
        }

        // Update session
        await TherapySession.update(updateData, { where: { id: sessionId } });

        // Get updated session
        const updatedSession = await TherapySession.findByPk(sessionId);

        console.log(`✅ Therapist ${req.user.email} updated session ${sessionId}`);

        res.json({
            message: 'Therapy session updated successfully',
            data: { session: updatedSession },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Therapist update session error:', error.message);
        res.status(500).json({
            error: 'Failed to update session',
            message: 'An error occurred while updating therapy session',
            timestamp: new Date().toISOString()
        });
    }
});

/**
 * @route   GET /api/v1/therapist/biometric/pending-approvals
 * @desc    Get all biometric submissions awaiting therapist approval
 * @access  Therapist, Admin
 */
router.get('/biometric/pending-approvals', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { BiometricData, User, PatientTherapistAssignment } = models;

        // Get assigned patient IDs
        let patientIds = [];
        if (req.user.role === 'therapist') {
            const assignments = await PatientTherapistAssignment.findAll({
                where: { therapist_id: req.user.id },
                attributes: ['patient_id']
            });
            patientIds = assignments.map(a => a.patient_id);

            // FOR TESTING: If no assignments, show ALL patients' pending approvals
            if (patientIds.length === 0) {
                console.log('⚠️ [pending-approvals] No patient assignments found for therapist. Showing ALL pending (testing mode).');
                const allPatients = await User.findAll({ where: { role: 'patient' }, attributes: ['id'] });
                patientIds = allPatients.map(p => p.id);
            }
        } else {
            // Admin sees all
            const allPatients = await User.findAll({ where: { role: 'patient' }, attributes: ['id'] });
            patientIds = allPatients.map(p => p.id);
        }

        if (patientIds.length === 0) {
            return res.json({ message: 'No patients found', data: { pending: [] }, timestamp: new Date().toISOString() });
        }

        // Fetch all biometric records for assigned patients
        const records = await BiometricData.findAll({
            where: { user_id: patientIds },
            attributes: ['id', 'user_id', 'encrypted_voice', 'encrypted_face', 'encryption_metadata', 'uploaded_at']
        });

        // Filter to pending in JS (approval_status stored in encryption_metadata JSON)
        const pending = records
            .filter(r => {
                const status = r.encryption_metadata?.approval_status;
                // Records without an approval_status field are legacy (treat as approved)
                return status === 'pending';
            })
            .map(async r => {
                const patient = await User.findByPk(r.user_id, { attributes: ['id', 'full_name', 'email'] });
                return {
                    biometric_id: r.id,
                    user_id: r.user_id,
                    patient_name: patient?.full_name || 'Unknown',
                    patient_email: patient?.email || '',
                    has_voice: !!r.encrypted_voice,
                    has_video: !!r.encrypted_face,
                    uploaded_at: r.uploaded_at || r.encryption_metadata?.createdAt || null
                };
            });

        const pendingResolved = await Promise.all(pending);

        console.log(`📋 [therapist/biometric/pending-approvals] ${pendingResolved.length} pending record(s) for therapist id=${req.user.id}`);

        res.json({
            message: 'Pending approvals retrieved',
            data: { pending: pendingResolved, total: pendingResolved.length },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Pending approvals error:', error.message);
        res.status(500).json({ error: 'Failed to retrieve pending approvals', message: error.message });
    }
});

/**
 * @route   PUT /api/v1/therapist/biometric/:userId/approval
 * @desc    Approve or reject a patient's biometric submission for model training
 * @access  Therapist, Admin
 * @body    { action: 'approved' | 'rejected', reason?: string }
 */
router.put('/biometric/:userId/approval', async (req, res) => {
    try {
        const patientId = parseInt(req.params.userId);
        const { action, reason } = req.body;

        if (!['approved', 'rejected'].includes(action)) {
            return res.status(400).json({ error: 'Invalid action', message: 'action must be approved or rejected' });
        }

        const { models } = require('../../../models');
        const { BiometricData, PatientTherapistAssignment, User } = models;

        // Verify therapist is assigned to this patient
        if (req.user.role === 'therapist') {
            const assignment = await PatientTherapistAssignment.findOne({
                where: { therapist_id: req.user.id, patient_id: patientId }
            });
            if (!assignment) {
                return res.status(403).json({ error: 'Access denied', message: 'You are not assigned to this patient.' });
            }
        }

        const record = await BiometricData.findOne({ where: { user_id: patientId } });
        if (!record) {
            return res.status(404).json({ error: 'Not found', message: 'No biometric data found for this patient.' });
        }

        const patient = await User.findByPk(patientId, { attributes: ['full_name', 'email'] });

        // Update approval_status in encryption_metadata
        record.encryption_metadata = {
            ...(record.encryption_metadata || {}),
            approval_status: action,
            approved_by: req.user.id,
            approved_by_email: req.user.email,
            approval_reason: reason || null,
            approval_timestamp: new Date().toISOString()
        };
        await record.save();

        const icon = action === 'approved' ? '✅' : '❌';
        console.log(`\n${icon} BIOMETRIC APPROVAL DECISION`);
        console.log(`   Table    : biometric_data`);
        console.log(`   Record   : id=${record.id}`);
        console.log(`   Patient  : ${patient?.full_name} (${patient?.email})`);
        console.log(`   Decision : ${action.toUpperCase()}`);
        console.log(`   By       : ${req.user.email}`);
        if (reason) console.log(`   Reason   : ${reason}`);
        console.log(`   Time     : ${new Date().toISOString()}\n`);

        res.json({
            message: `Biometric data ${action} successfully`,
            data: { user_id: patientId, action, approved_by: req.user.email, timestamp: new Date().toISOString() },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Approval update error:', error.message);
        res.status(500).json({ error: 'Approval failed', message: error.message });
    }
});

/**
 * @route   POST /api/v1/therapist/biometric/:userId/process
 * @desc    Run Whisper pronunciation scoring on a patient's voice recording.
 *          Decrypts audio → calls score_pronunciation.py → stores real ai_score
 *          into a new TherapySession row → returns scoring result.
 * @access  Therapist (assigned), Admin
 */
router.post('/biometric/:userId/process', async (req, res) => {
    const os = require('os');
    const path = require('path');
    const fsSync = require('fs');
    const { spawn } = require('child_process');

    let tempFile = null;
    try {
        const patientId = parseInt(req.params.userId);
        const { models } = require('../../../models');
        const { BiometricData, PatientTherapistAssignment, TherapySession, User } = models;

        // Verify therapist is assigned to this patient
        if (req.user.role === 'therapist') {
            const assignment = await PatientTherapistAssignment.findOne({
                where: { therapist_id: req.user.id, patient_id: patientId }
            });
            if (!assignment) {
                return res.status(403).json({ error: 'Access denied', message: 'You are not assigned to this patient.' });
            }
        }

        const record = await BiometricData.findOne({ where: { user_id: patientId } });
        if (!record || !record.encrypted_voice) {
            return res.status(404).json({ error: 'Not found', message: 'No voice recording found for this patient.' });
        }

        const voiceMeta = record.encryption_metadata?.voice;
        if (!voiceMeta) {
            return res.status(422).json({ error: 'Missing metadata', message: 'Voice encryption metadata missing.' });
        }

        // Determine target phrase: prefer stored value, fall back to body param
        const targetPhrase = record.target_phrase || req.body?.target_phrase || 'speech therapy exercise';

        console.log(`📋 [process] Target phrase source:`, {
            from_database: record.target_phrase || '(not set)',
            from_request: req.body?.target_phrase || '(not set)',
            final_used: targetPhrase
        });

        // Decrypt voice audio to a temp file
        const { decryptVoiceData } = require('../../../utils/encryption');
        const audioBuffer = decryptVoiceData(record.encrypted_voice, voiceMeta);
        tempFile = path.join(os.tmpdir(), `whisper_${patientId}_${Date.now()}.webm`);
        fsSync.writeFileSync(tempFile, audioBuffer);

        // Locate the Python script
        const scriptPath = path.join(__dirname, '../../../python/score_pronunciation.py');
        console.log(`🤖 [process] Running Whisper on patient ${patientId} — target: "${targetPhrase}"`);

        // Call Python Whisper scorer
        // Use 'py' launcher on Windows (python may not be in PATH); fall back to 'python3' / 'python'
        const pyExe = process.platform === 'win32' ? 'py' : (process.env.PYTHON_BIN || 'python3');
        const scoringResult = await new Promise((resolve) => {
            // Build command - escape paths with quotes for Windows shell
            const escapedScriptPath = `"${scriptPath}"`;
            const escapedTempFile = `"${tempFile}"`;
            const phraseWords = targetPhrase.split(' ').map(w => `"${w}"`).join(' ');
            const fullCommand = `${pyExe} ${escapedScriptPath} ${escapedTempFile} ${phraseWords}`;

            console.log(`🐍 [process] Executing: ${fullCommand}`);

            // On Windows, use shell to find 'py' in PATH
            const spawnOptions = {
                timeout: 120_000,
                shell: process.platform === 'win32',
                windowsHide: true
            };

            // When using shell:true, pass command as single string, not array
            const proc = process.platform === 'win32'
                ? spawn(fullCommand, [], spawnOptions)  // Windows: command as string
                : spawn(pyExe, [scriptPath, tempFile, ...targetPhrase.split(' ')], spawnOptions); // Unix: args array

            let stdout = '';
            let stderr = '';
            proc.stdout.on('data', d => { stdout += d.toString(); });
            proc.stderr.on('data', d => { stderr += d.toString(); });
            proc.on('close', (code) => {
                console.log(`🐍 [process] Python process exited with code ${code}`);
                if (stdout) console.log(`📤 [process] Python stdout:`, stdout.substring(0, 500));
                if (stderr) console.log(`⚠️ [process] Python stderr:`, stderr.substring(0, 500));
                try {
                    resolve(JSON.parse(stdout.trim()));
                } catch (parseErr) {
                    resolve({ error: stderr || stdout || 'Whisper script failed to produce valid JSON', raw: stdout });
                }
            });
            proc.on('error', e => {
                console.error(`❌ [process] Spawn error:`, e.message);
                resolve({ error: `Failed to spawn Python: ${e.message}. Check if 'py' or 'python' is in PATH.` });
            });
        });

        // Clean up temp file
        try { fsSync.unlinkSync(tempFile); tempFile = null; } catch (_) { }

        if (scoringResult.error) {
            console.error('❌ [process] Whisper error:', scoringResult.error);
            return res.status(500).json({
                error: 'Scoring failed', message: scoringResult.error,
                install_hint: scoringResult.install_hint || undefined
            });
        }

        const aiScore = scoringResult.score;
        const transcript = scoringResult.transcript || '';
        const issues = scoringResult.issues || [];

        // DETAILED LOGGING for debugging incorrect scores
        console.log(`\n📊 ────────────────────────────────────────────────────`);
        console.log(`🎤 WHISPER SCORING BREAKDOWN — Patient ID: ${patientId}`);
        console.log(`   Target Phrase    : "${targetPhrase}"`);
        console.log(`   Transcript       : "${transcript}"`);
        console.log(`   ─────────────────────────────────────────────────────`);
        console.log(`   Final Score      : ${aiScore}%`);
        console.log(`   Text Accuracy    : ${scoringResult.text_accuracy}%`);
        console.log(`   Speech Ratio     : ${scoringResult.speech_ratio}%`);
        console.log(`   Pitch Stability  : ${scoringResult.pitch_stability}%`);
        console.log(`   Energy Score     : ${scoringResult.energy_score}%`);
        console.log(`   Issues           : ${issues.length ? issues.join('; ') : 'None'}`);
        console.log(`────────────────────────────────────────────────────────\n`);

        // Build human-readable therapist note from Whisper results
        const issueStr = issues.length ? ` Issues detected: ${issues.join('; ')}.` : '';
        const sessionNote = `[AI Analysis — Whisper] Transcript: "${transcript}". ` +
            `Text accuracy: ${scoringResult.text_accuracy}%, ` +
            `Speech ratio: ${scoringResult.speech_ratio}%, ` +
            `Pitch stability: ${scoringResult.pitch_stability}%.` +
            issueStr;

        // Save a real TherapySession with the Whisper score
        const session = await TherapySession.create({
            user_id: patientId,
            ai_score: aiScore,
            therapist_notes: sessionNote
        });

        console.log(`✅ [process] TherapySession id=${session.id} | score=${aiScore}% | patient_id=${patientId}`);

        res.json({
            message: 'Whisper scoring complete',
            data: {
                session_id: session.id,
                user_id: patientId,
                score: aiScore,
                grade: aiScore >= 85 ? 'Excellent' : aiScore >= 65 ? 'Good' : 'Needs Attention',
                transcript,
                target_phrase: targetPhrase,
                text_accuracy: scoringResult.text_accuracy,
                speech_ratio: scoringResult.speech_ratio,
                pitch_stability: scoringResult.pitch_stability,
                issues,
                engine: scoringResult.engine || 'whisper_base'
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        if (tempFile) { try { require('fs').unlinkSync(tempFile); } catch (_) { } }
        console.error('❌ [biometric/process] Error:', error.message);
        console.error('❌ [biometric/process] Stack:', error.stack);
        res.status(500).json({ error: 'Processing failed', message: error.message, stack: error.stack.substring(0, 500) });
    }
});

/**
 * @route   GET /api/v1/therapist/biometric/:userId/voice
 * @desc    Decrypt and stream a patient's voice recording (therapist access)
 * @access  Therapist (assigned patients), Admin
 */
router.get('/biometric/:userId/voice', async (req, res) => {
    try {
        const patientId = parseInt(req.params.userId);
        const { models } = require('../../../models');
        const { BiometricData, PatientTherapistAssignment } = models;

        // Verify therapist is assigned to this patient (unless admin)
        if (req.user.role === 'therapist') {
            const assignment = await PatientTherapistAssignment.findOne({
                where: { therapist_id: req.user.id, patient_id: patientId }
            });
            if (!assignment) {
                return res.status(403).json({ error: 'Access denied', message: 'You are not assigned to this patient.' });
            }
        }

        const record = await BiometricData.findOne({ where: { user_id: patientId } });
        if (!record || !record.encrypted_voice) {
            return res.status(404).json({ error: 'Not found', message: 'No voice recording found for this patient.' });
        }

        const metadata = record.encryption_metadata?.voice;
        if (!metadata) {
            return res.status(422).json({ error: 'Missing metadata', message: 'Voice encryption metadata is missing.' });
        }

        const decrypted = decryptVoiceData(record.encrypted_voice, metadata);

        res.setHeader('Content-Type', 'audio/webm');
        res.setHeader('Content-Length', decrypted.length);
        res.setHeader('Content-Disposition', `inline; filename="voice_patient_${patientId}.webm"`);
        res.send(decrypted);
    } catch (error) {
        console.error('❌ Voice stream error:', error.message);
        res.status(500).json({ error: 'Stream failed', message: error.message });
    }
});

/**
 * @route   GET /api/v1/therapist/biometric/:userId/video
 * @desc    Decrypt and stream a patient's video recording (therapist access)
 * @access  Therapist (assigned patients), Admin
 */
router.get('/biometric/:userId/video', async (req, res) => {
    try {
        const patientId = parseInt(req.params.userId);
        const { models } = require('../../../models');
        const { BiometricData, PatientTherapistAssignment } = models;

        // Verify therapist is assigned to this patient (unless admin)
        if (req.user.role === 'therapist') {
            const assignment = await PatientTherapistAssignment.findOne({
                where: { therapist_id: req.user.id, patient_id: patientId }
            });
            if (!assignment) {
                return res.status(403).json({ error: 'Access denied', message: 'You are not assigned to this patient.' });
            }
        }

        const record = await BiometricData.findOne({ where: { user_id: patientId } });
        if (!record || !record.encrypted_face) {
            return res.status(404).json({ error: 'Not found', message: 'No video recording found for this patient.' });
        }

        const metadata = record.encryption_metadata?.face;
        if (!metadata) {
            return res.status(422).json({ error: 'Missing metadata', message: 'Video encryption metadata is missing.' });
        }

        const decrypted = decryptFaceData(record.encrypted_face, metadata);

        res.setHeader('Content-Type', 'video/webm');
        res.setHeader('Content-Length', decrypted.length);
        res.setHeader('Content-Disposition', `inline; filename="video_patient_${patientId}.webm"`);
        res.send(decrypted);
    } catch (error) {
        console.error('❌ Video stream error:', error.message);
        res.status(500).json({ error: 'Stream failed', message: error.message });
    }
});

module.exports = router;