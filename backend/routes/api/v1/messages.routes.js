/**
 * Therapist Messaging Routes — Database-backed
 * Therapist ↔ Patient messaging with AI feedback and exercise attachments
 */

const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { authenticateToken, isTherapist } = require('../../../middleware/auth');

router.use(authenticateToken, isTherapist);

/* ─── GET /therapist/messages/conversations ─── */
// Returns all patients assigned to this therapist with latest message info
router.get('/conversations', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { User, PatientTherapistAssignment, Message } = models;
        const therapistId = req.user.id;

        // Get all assigned patient IDs
        const assignments = await PatientTherapistAssignment.findAll({
            where: { therapist_id: therapistId },
            attributes: ['patient_id'],
        });
        const patientIds = assignments.map(a => a.patient_id);

        if (patientIds.length === 0) {
            return res.json({ success: true, data: [] });
        }

        const patients = await User.findAll({
            where: { id: patientIds, role: 'patient' },
            attributes: ['id', 'full_name', 'email'],
        });

        // For each patient build conversation summary
        const result = await Promise.all(patients.map(async (p) => {
            const pid = p.id;

            // latest message in thread
            const lastMsg = await Message.findOne({
                where: {
                    [Op.or]: [
                        { from_id: therapistId, to_id: pid },
                        { from_id: pid, to_id: therapistId },
                    ],
                },
                order: [['created_at', 'DESC']],
                attributes: ['body', 'created_at', 'message_type'],
            });

            // unread count (messages FROM patient that are unread)
            const unread = await Message.count({
                where: { from_id: pid, to_id: therapistId, is_read: false },
            });

            return {
                patient_id: pid,
                patient_name: p.full_name,
                patient_email: p.email,
                last_message: lastMsg?.body || null,
                last_message_at: lastMsg?.created_at || null,
                unread_count: unread,
            };
        }));

        // Sort by latest message
        result.sort((a, b) => {
            if (!a.last_message_at) return 1;
            if (!b.last_message_at) return -1;
            return new Date(b.last_message_at) - new Date(a.last_message_at);
        });

        res.json({ success: true, data: result });
    } catch (e) {
        console.error('GET /messages/conversations error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── GET /therapist/messages/patient/:patientId/ai-sessions ─── */
// Returns recent scored sessions for a patient so therapist can send AI feedback
router.get('/patient/:patientId/ai-sessions', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { TherapySession, User } = models;
        const patientId = parseInt(req.params.patientId);

        // Verify assignment
        const { PatientTherapistAssignment } = models;
        const assigned = await PatientTherapistAssignment.findOne({
            where: { therapist_id: req.user.id, patient_id: patientId },
        });
        if (!assigned) return res.status(403).json({ success: false, message: 'Not assigned to this patient' });

        const sessions = await TherapySession.findAll({
            where: { user_id: patientId, ai_score: { [Op.not]: null } },
            order: [['created_at', 'DESC']],
            limit: 10,
            attributes: ['id', 'ai_score', 'therapist_notes', 'created_at'],
        });

        res.json({ success: true, data: sessions });
    } catch (e) {
        console.error('GET /ai-sessions error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── GET /therapist/messages/:patientId ─── full thread ─── */
router.get('/:patientId', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Message } = models;
        const therapistId = req.user.id;
        const patientId = parseInt(req.params.patientId);

        const thread = await Message.findAll({
            where: {
                [Op.or]: [
                    { from_id: therapistId, to_id: patientId },
                    { from_id: patientId, to_id: therapistId },
                ],
            },
            order: [['created_at', 'ASC']],
        });

        // Mark patient's messages as read
        await Message.update(
            { is_read: true },
            { where: { from_id: patientId, to_id: therapistId, is_read: false } }
        );

        res.json({ success: true, data: thread.map(m => m.toJSON()) });
    } catch (e) {
        console.error('GET /messages/:patientId error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── POST /therapist/messages/:patientId ─── send message ─── */
// Supports message_type: 'text' | 'ai_feedback' | 'exercise'
router.post('/:patientId', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Message } = models;
        const {
            body,
            message_type = 'text',
            exercise_id = null,
            exercise_name = null,
            ai_session_id = null,
            ai_score = null,
            ai_feedback_text = null,
        } = req.body;

        if (!body?.trim()) return res.status(400).json({ success: false, message: 'body is required' });

        const msg = await Message.create({
            from_id: req.user.id,
            from_role: 'therapist',
            to_id: parseInt(req.params.patientId),
            body: body.trim(),
            message_type,
            exercise_id: exercise_id ? parseInt(exercise_id) : null,
            exercise_name: exercise_name || null,
            ai_session_id: ai_session_id ? parseInt(ai_session_id) : null,
            ai_score: ai_score !== null ? parseFloat(ai_score) : null,
            ai_feedback_text: ai_feedback_text || null,
            is_read: false,
        });

        res.status(201).json({ success: true, data: msg.toJSON() });
    } catch (e) {
        console.error('POST /messages/:patientId error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

module.exports = router;
