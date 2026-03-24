/**
 * Exercise Library Routes — Database-backed
 * Therapist can browse built-in exercises, create custom ones, and assign to patients
 */

const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const { authenticateToken, isTherapist } = require('../../../middleware/auth');

router.use(authenticateToken, isTherapist);

/* ─── Built-in seed data ─── */
const BUILTIN_SEED = [
    { name: "Vowel Prolongation", category: "Voice", difficulty: "Beginner", duration_minutes: 5, description: "Sustain each vowel sound (A, E, I, O, U) for as long as comfortably possible.", instructions: "1. Take a deep breath.\n2. Sustain 'Ahh' for 5–10 seconds.\n3. Repeat for E, I, O, U.\n4. Rest 30 seconds between vowels.\n5. Complete 3 sets.", goals: "Improve vocal endurance, breath control, and phonation stability.", target_score_min: 70, tags: ["breathing", "phonation", "voice"], built_in: true, created_by: null },
    { name: "Tongue Twisters", category: "Articulation", difficulty: "Intermediate", duration_minutes: 10, description: "Practice classic tongue twisters to improve articulation speed, clarity, and muscle coordination.", instructions: "1. Start slowly and clearly.\n2. Gradually increase speed.\n3. Examples: 'She sells seashells', 'Peter Piper picked a peck'.\n4. Record yourself.\n5. Do 5 repetitions each.", goals: "Strengthen articulatory muscles and improve speech clarity at speed.", target_score_min: 65, tags: ["articulation", "clarity", "speed"], built_in: true, created_by: null },
    { name: "Diaphragmatic Breathing", category: "Voice", difficulty: "Beginner", duration_minutes: 8, description: "Learn to breathe from the diaphragm to support voice projection.", instructions: "1. Lie down or sit comfortably.\n2. Hand on chest, hand on belly.\n3. Inhale — belly rises, chest stays still.\n4. Exhale slowly through pursed lips.\n5. Practice 5–8 minutes daily.", goals: "Develop diaphragmatic breathing to support louder, clearer speech.", target_score_min: 60, tags: ["breathing", "voice", "relaxation"], built_in: true, created_by: null },
    { name: "Syllable Stress Drills", category: "Fluency", difficulty: "Intermediate", duration_minutes: 12, description: "Read sentences with deliberate stress on specific syllables to improve prosody.", instructions: "1. Use word lists (REcord vs reCORD).\n2. Read each aloud stressing the marked syllable.\n3. Use a mirror.\n4. Do 3 passes.\n5. Record and compare.", goals: "Improve prosodic accuracy and reduce monotone speech.", target_score_min: 68, tags: ["prosody", "fluency", "stress"], built_in: true, created_by: null },
    { name: "Minimal Pairs Practice", category: "Articulation", difficulty: "Beginner", duration_minutes: 10, description: "Distinguish and produce minimal pairs to sharpen phoneme discrimination.", instructions: "1. Listen to pair (e.g., 'bat' vs 'pat').\n2. Repeat clearly.\n3. Use in a sentence.\n4. Cover 10 pairs per session.\n5. Ask therapist to verify.", goals: "Improve phoneme discrimination and precise articulation.", target_score_min: 65, tags: ["phonetics", "articulation", "discrimination"], built_in: true, created_by: null },
    { name: "Slow Speech Rate Training", category: "Fluency", difficulty: "Beginner", duration_minutes: 15, description: "Practice at a deliberately slow, controlled rate to reduce stuttering.", instructions: "1. Choose a short paragraph.\n2. Read at half your normal speed.\n3. Pause 2 seconds at every punctuation mark.\n4. Focus on smooth word transitions.\n5. Gradually increase rate.", goals: "Establish fluent speech patterns by removing time pressure.", target_score_min: 72, tags: ["fluency", "rate", "stuttering"], built_in: true, created_by: null },
    { name: "Oral Motor Warm-Up", category: "Articulation", difficulty: "Beginner", duration_minutes: 5, description: "Warm up lips, tongue, and jaw before a therapy session.", instructions: "1. Lips: press firmly 10×, blow raspberries.\n2. Tongue: tip to roof, sides, extend out (10× each).\n3. Jaw: open wide 5s, close slowly (10×).\n4. Cheeks: puff out, shift side to side.\n5. Do before every session.", goals: "Increase range of motion and reduce articulatory fatigue.", target_score_min: 55, tags: ["warm-up", "motor", "articulation"], built_in: true, created_by: null },
    { name: "Narrative Retelling", category: "Language", difficulty: "Advanced", duration_minutes: 20, description: "Listen to a short story then retell it focusing on complete sentences and grammar.", instructions: "1. Listen to a 60–90 second clip.\n2. Take 30 seconds of notes.\n3. Retell in 2–3 minutes.\n4. Therapist rates completeness and grammar.\n5. Compare retelling to original.", goals: "Strengthen narrative language, sentence formulation, and connected discourse.", target_score_min: 75, tags: ["language", "narrative", "grammar"], built_in: true, created_by: null },
    { name: "Pitch Modulation", category: "Voice", difficulty: "Advanced", duration_minutes: 15, description: "Slide between pitch levels in a controlled way to develop expressive intonation.", instructions: "1. Hum a comfortable mid-pitch.\n2. Slide down to lowest (3s).\n3. Slide to mid then up to highest (3s each).\n4. Speak a sentence with wide pitch range.\n5. Track range on a piano app.", goals: "Expand pitch range and improve prosodic expressiveness.", target_score_min: 78, tags: ["pitch", "voice", "intonation"], built_in: true, created_by: null },
    { name: "Reading Aloud — Daily Passage", category: "Fluency", difficulty: "Intermediate", duration_minutes: 10, description: "Read a daily passage aloud at natural pace focusing on fluency and expression.", instructions: "1. Choose ~200 words.\n2. Read silently first.\n3. Read aloud at natural pace.\n4. Re-read difficult sections 3×.\n5. Record and note disfluencies.", goals: "Build reading fluency and transfer fluent patterns to connected speech.", target_score_min: 70, tags: ["fluency", "reading", "naturalness"], built_in: true, created_by: null },
];

/* ─── Seed built-in exercises once after server starts ─── */
let seeded = false;
async function seedBuiltins() {
    if (seeded) return;
    seeded = true;
    try {
        const { models } = require('../../../models');
        const { Exercise } = models;
        if (!Exercise) return;
        const count = await Exercise.count({ where: { built_in: true } });
        if (count === 0) {
            await Exercise.bulkCreate(BUILTIN_SEED);
            console.log('✅ Built-in exercises seeded to database');
        }
    } catch (e) {
        console.warn('⚠️  Exercise seed warning:', e.message);
    }
}
// Seed after the database has had time to sync
setTimeout(seedBuiltins, 3000);

/* ─── GET /therapist/exercises ─── */
router.get('/', async (req, res) => {
    try {
        await seedBuiltins();
        const { models } = require('../../../models');
        const { Exercise, Message } = models;
        const { category, difficulty, search } = req.query;
        const therapistId = req.user.id;

        const where = {
            [Op.or]: [{ built_in: true }, { created_by: therapistId }],
        };
        if (category && category !== 'All') where.category = category;
        if (difficulty && difficulty !== 'All') where.difficulty = difficulty;
        if (search) {
            where[Op.and] = [{ [Op.or]: [{ name: { [Op.like]: `%${search}%` } }, { description: { [Op.like]: `%${search}%` } }] }];
        }

        const exercises = await Exercise.findAll({ where, order: [['built_in', 'DESC'], ['name', 'ASC']] });

        const enriched = await Promise.all(exercises.map(async (ex) => {
            const plain = ex.toJSON();
            if (Message) {
                plain.assignment_count = await Message.count({
                    where: { from_id: therapistId, exercise_id: ex.id, message_type: 'exercise' },
                });
            } else {
                plain.assignment_count = 0;
            }
            return plain;
        }));

        res.json({ success: true, data: enriched });
    } catch (e) {
        console.error('GET /exercises error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── POST /therapist/exercises ─── create custom exercise ─── */
router.post('/', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Exercise } = models;
        const { name, category, difficulty, duration_minutes, description, instructions, goals, target_score_min, tags } = req.body;
        if (!name?.trim()) return res.status(400).json({ success: false, message: 'name is required' });

        const exercise = await Exercise.create({
            name: name.trim(), category: category || 'Articulation', difficulty: difficulty || 'Beginner',
            duration_minutes: parseInt(duration_minutes) || 10,
            description: description || '', instructions: instructions || '', goals: goals || '',
            target_score_min: parseInt(target_score_min) || 65,
            tags: tags || [], built_in: false, created_by: req.user.id,
        });
        res.status(201).json({ success: true, data: exercise });
    } catch (e) {
        console.error('POST /exercises error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── POST /therapist/exercises/:id/assign ─── assign exercise to a patient ─── */
router.post('/:id/assign', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Exercise, Message, PatientTherapistAssignment } = models;
        const { patient_id, notes } = req.body;
        const therapistId = req.user.id;

        if (!patient_id) return res.status(400).json({ success: false, message: 'patient_id is required' });

        // Verify the exercise exists
        const ex = await Exercise.findByPk(req.params.id);
        if (!ex) return res.status(404).json({ success: false, message: 'Exercise not found' });

        // Verify therapist is assigned to this patient
        const assignment = await PatientTherapistAssignment.findOne({
            where: { therapist_id: therapistId, patient_id },
        });
        if (!assignment) return res.status(403).json({ success: false, message: 'Patient not assigned to you' });

        // Build the message body
        const body = [
            `📋 Exercise Assigned: "${ex.name}"`,
            `Category: ${ex.category} · Difficulty: ${ex.difficulty} · Duration: ${ex.duration_minutes} min`,
            '',
            ex.description,
            '',
            `📝 Instructions:\n${ex.instructions}`,
            '',
            `🎯 Goal: ${ex.goals}`,
            `Target Score: ${ex.target_score_min}%`,
            notes ? `\n💬 Note from therapist: ${notes}` : '',
        ].filter(l => l !== null).join('\n').trim();

        const message = await Message.create({
            from_id: therapistId,
            from_role: 'therapist',
            to_id: patient_id,
            body,
            message_type: 'exercise',
            exercise_id: ex.id,
            exercise_name: ex.name,
            is_read: false,
        });

        res.status(201).json({ success: true, data: message, exercise: ex });
    } catch (e) {
        console.error('POST /exercises/:id/assign error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── PUT /therapist/exercises/:id ─── update own custom exercise ─── */
router.put('/:id', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Exercise } = models;
        const ex = await Exercise.findOne({ where: { id: req.params.id, created_by: req.user.id, built_in: false } });
        if (!ex) return res.status(404).json({ success: false, message: 'Exercise not found or not editable' });
        const { name, category, difficulty, duration_minutes, description, instructions, goals, target_score_min } = req.body;
        await ex.update({ name: name?.trim() || ex.name, category: category || ex.category, difficulty: difficulty || ex.difficulty, duration_minutes: parseInt(duration_minutes) || ex.duration_minutes, description, instructions, goals, target_score_min: parseInt(target_score_min) || ex.target_score_min });
        res.json({ success: true, data: ex });
    } catch (e) {
        console.error('PUT /exercises/:id error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

/* ─── DELETE /therapist/exercises/:id ─── */
router.delete('/:id', async (req, res) => {
    try {
        const { models } = require('../../../models');
        const { Exercise } = models;
        const ex = await Exercise.findOne({ where: { id: req.params.id, created_by: req.user.id, built_in: false } });
        if (!ex) return res.status(404).json({ success: false, message: 'Exercise not found or not editable' });
        await ex.destroy();
        res.json({ success: true, message: 'Deleted' });
    } catch (e) {
        console.error('DELETE /exercises/:id error:', e.message);
        res.status(500).json({ success: false, message: e.message });
    }
});

module.exports = router;
