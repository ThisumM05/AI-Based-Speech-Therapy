/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║         AI THERAPY — DATABASE SEED SCRIPT                   ║
 * ║  Populates the database with realistic demo data            ║
 * ║  Location: backend/db-scripts/seedDatabase.js               ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * Usage (run from the backend/ directory):
 *   node db-scripts/seedDatabase.js
 *   node db-scripts/seedDatabase.js --yes     ← skip confirmation
 *
 * What it creates:
 *   • 2 Admin users
 *   • 10 Therapist users
 *   • 19 Patient users
 *   • Patient–Therapist assignments
 *   • 13 Speech exercises (Articulation / Fluency / Voice / Language)
 *   • ~700 Therapy sessions
 *   • Messages (AI feedback + check-ins + exercise assignments)
 *   • Biometric data records
 *   • 1 000 Audit log entries
 *
 * MariaDB / MySQL:
 *   The seed script does NOT open its own DB connection — it re-uses the
 *   Sequelize models loaded via ../models, which respect DB_DIALECT (or
 *   default to 'mariadb'). If you are running MySQL set DB_DIALECT=mysql2
 *   in your .env before running this script.
 */

'use strict';

const path = require('path');
const readline = require('readline');

// ─── Load .env from backend root ─────────────────────────────────────────────
const BACKEND_DIR = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(BACKEND_DIR, '.env') });

// ─── Console helpers ──────────────────────────────────────────────────────────
const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
};
const ok = (msg) => console.log(`   ${c.green}✅${c.reset}  ${msg}`);
const warn = (msg) => console.log(`   ${c.yellow}⚠️ ${c.reset}  ${msg}`);
const info = (msg) => console.log(`   ${c.cyan}ℹ️ ${c.reset}  ${msg}`);
const fail = (msg) => console.log(`   ${c.red}❌${c.reset}  ${msg}`);

// ─── Argument parsing ─────────────────────────────────────────────────────────
function parseArgs() {
    const args = process.argv.slice(2);
    return { skipConfirm: args.includes('--yes') || args.includes('-y') };
}

// ─── Confirm prompt ───────────────────────────────────────────────────────────
function confirm(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(question, (ans) => {
            rl.close();
            resolve(ans.trim().toLowerCase());
        });
    });
}

// ─── Main seed function ───────────────────────────────────────────────────────
async function seedDatabase() {
    // Models are located one directory above db-scripts/
    const { models } = require('../models');

    // Lazy-load bcrypt and faker so missing packages give clear errors
    let bcrypt, faker;
    try { bcrypt = require('bcrypt'); }
    catch { fail("'bcrypt' not found — run: npm install bcrypt"); process.exit(1); }
    try { ({ faker } = require('@faker-js/faker')); }
    catch { fail("'@faker-js/faker' not found — run: npm install @faker-js/faker"); process.exit(1); }

    // ── Confirmation ─────────────────────────────────────────────────────────
    const { skipConfirm } = parseArgs();
    if (!skipConfirm) {
        console.log();
        warn(`This will DELETE all existing rows and reseed the database.`);
        warn(`Database: ${c.bold}${process.env.DB_NAME}${c.reset}  Host: ${process.env.DB_HOST}`);
        console.log();
        const ans = await confirm(`  ${c.bold}Continue? [y/N]${c.reset} `);
        if (ans !== 'y' && ans !== 'yes') {
            info('Seeding cancelled.');
            process.exit(0);
        }
    }

    console.log();
    console.log(`${c.bold}${c.cyan}🌱  Starting database seeding…${c.reset}\n`);

    // ── 0. Clear existing data ────────────────────────────────────────────────
    console.log(`${c.bold}🗑️   Clearing existing data…${c.reset}`);

    // Delete in dependency order (children before parents)
    if (models.AuditLog) { await models.AuditLog.destroy({ where: {} }); ok('Deleted audit logs'); }
    if (models.BiometricData) { await models.BiometricData.destroy({ where: {} }); ok('Deleted biometric data'); }
    if (models.Message) { await models.Message.destroy({ where: {} }); ok('Deleted messages'); }
    if (models.TherapySession) { await models.TherapySession.destroy({ where: {} }); ok('Deleted therapy sessions'); }
    if (models.PatientTherapistAssignment) {
        await models.PatientTherapistAssignment.destroy({ where: {} });
        ok('Deleted patient-therapist assignments');
    }
    if (models.Exercise) { await models.Exercise.destroy({ where: {} }); ok('Deleted exercises'); }
    await models.User.destroy({ where: {} });
    ok('Deleted users');

    console.log();

    // ── 1. Users ──────────────────────────────────────────────────────────────
    console.log(`${c.bold}👥  Creating users…${c.reset}`);

    const users = [];
    const therapists = [];
    const patients = [];

    // Admins
    const adminPwd = await bcrypt.hash('AdminPass123!', 12);
    for (const { full_name, email, username } of [
        { full_name: 'Dr. Sarah Chen', email: 'admin@speechtherapy.com', username: 'admin' },
        { full_name: 'Michael Rodriguez', email: 'admin2@speechtherapy.com', username: 'admin2' },
    ]) {
        users.push(await models.User.create({ full_name, email, username, password_hash: adminPwd, role: 'admin' }));
    }

    // Therapists
    const therapistPwd = await bcrypt.hash('TherapistPass123!', 12);
    for (const { full_name, email, username } of [
        { full_name: 'Dr. Sarah Smith', email: 'therapist@speechtherapy.com', username: 'therapist1' },
        { full_name: 'Dr. Emily Watson', email: 'emily.watson@speechtherapy.com', username: 'emily.watson' },
        { full_name: 'Dr. James Miller', email: 'james.miller@speechtherapy.com', username: 'james.miller' },
        { full_name: 'Dr. Lisa Anderson', email: 'lisa.anderson@speechtherapy.com', username: 'lisa.anderson' },
        { full_name: 'Dr. Robert Taylor', email: 'robert.taylor@speechtherapy.com', username: 'robert.taylor' },
        { full_name: 'Dr. Jennifer Lee', email: 'jennifer.lee@speechtherapy.com', username: 'jennifer.lee' },
        { full_name: 'Dr. Michael Chang', email: 'michael.chang@speechtherapy.com', username: 'michael.chang' },
        { full_name: 'Dr. Patricia Garcia', email: 'patricia.garcia@speechtherapy.com', username: 'patricia.garcia' },
        { full_name: 'Dr. David Kim', email: 'david.kim@speechtherapy.com', username: 'david.kim' },
        { full_name: 'Dr. Rachel Cohen', email: 'rachel.cohen@speechtherapy.com', username: 'rachel.cohen' },
    ]) {
        const u = await models.User.create({ full_name, email, username, password_hash: therapistPwd, role: 'therapist' });
        users.push(u);
        therapists.push(u);
    }

    // Patients
    const patientPwd = await bcrypt.hash('PatientPass123!', 12);
    for (const { full_name, email, username } of [
        { full_name: 'Mark Thompson', email: 'mark.thompson@speechtherapy.com', username: 'mark.thompson' },
        { full_name: 'Elena Rodriguez', email: 'elena.rodriguez@speechtherapy.com', username: 'elena.rodriguez' },
        { full_name: 'Samuel Smith', email: 'samuel.smith@speechtherapy.com', username: 'samuel.smith' },
        { full_name: 'Sophie Williams', email: 'sophie.williams@speechtherapy.com', username: 'sophie.williams' },
        { full_name: 'David Brown', email: 'david.brown@speechtherapy.com', username: 'david.brown' },
        { full_name: 'Emma Davis', email: 'emma.davis@speechtherapy.com', username: 'emma.davis' },
        { full_name: 'Jake Martinez', email: 'jake.martinez@speechtherapy.com', username: 'jake.martinez' },
        { full_name: 'Olivia Garcia', email: 'olivia.garcia@speechtherapy.com', username: 'olivia.garcia' },
        { full_name: 'Noah Wilson', email: 'noah.wilson@speechtherapy.com', username: 'noah.wilson' },
        { full_name: 'Ava Anderson', email: 'ava.anderson@speechtherapy.com', username: 'ava.anderson' },
        { full_name: 'Liam Thomas', email: 'liam.thomas@speechtherapy.com', username: 'liam.thomas' },
        { full_name: 'Mia Jackson', email: 'mia.jackson@speechtherapy.com', username: 'mia.jackson' },
        { full_name: 'Ethan White', email: 'ethan.white@speechtherapy.com', username: 'ethan.white' },
        { full_name: 'Isabella Martinez', email: 'isabella.martinez@speechtherapy.com', username: 'isabella.martinez' },
        { full_name: 'Lucas Anderson', email: 'lucas.anderson@speechtherapy.com', username: 'lucas.anderson' },
        { full_name: 'Charlotte Brown', email: 'charlotte.brown@speechtherapy.com', username: 'charlotte.brown' },
        { full_name: 'Benjamin Taylor', email: 'benjamin.taylor@speechtherapy.com', username: 'benjamin.taylor' },
    ]) {
        // Note: facial_image is intentionally NULL - use add-facial-images.js script if needed for testing
        const u = await models.User.create({
            full_name,
            email,
            username,
            password_hash: patientPwd,
            role: 'patient',
            facial_image: null  // Explicit NULL - no facial images in seed data
        });
        users.push(u);
        patients.push(u);
    }

    ok(`Created ${users.length} users — ${therapists.length} therapists, ${patients.length} patients, 2 admins`);
    console.log();

    // ── 1a. Patient–Therapist assignments ─────────────────────────────────────
    const assignments = [];
    const admin = users.find(u => u.role === 'admin');

    if (models.PatientTherapistAssignment) {
        console.log(`${c.bold}🔗  Creating patient-therapist assignments…${c.reset}`);

        for (const patient of patients) {
            const primary = therapists[Math.floor(Math.random() * therapists.length)];
            assignments.push(await models.PatientTherapistAssignment.create({
                patient_id: patient.id,
                therapist_id: primary.id,
                assigned_by: admin?.id ?? null,
                notes: `Primary assignment for ${patient.full_name}`,
            }));

            if (Math.random() < 0.3) {
                const others = therapists.filter(t => t.id !== primary.id);
                if (others.length) {
                    const secondary = others[Math.floor(Math.random() * others.length)];
                    assignments.push(await models.PatientTherapistAssignment.create({
                        patient_id: patient.id,
                        therapist_id: secondary.id,
                        assigned_by: admin?.id ?? null,
                        notes: `Secondary assignment for ${patient.full_name}`,
                    }));
                }
            }
        }
        ok(`Created ${assignments.length} patient-therapist assignments`);
        console.log();
    } else {
        warn('PatientTherapistAssignment model not found — skipping assignments');
    }

    // ── 1b. Exercises ─────────────────────────────────────────────────────────
    const exercises = [];

    if (models.Exercise) {
        console.log(`${c.bold}🏋️   Creating exercises…${c.reset}`);

        const exerciseData = [
            // Articulation
            {
                name: 'Mirror Mouth Movement', category: 'Articulation', difficulty: 'Beginner', duration_minutes: 10,
                description: 'Practice precise mouth movements in front of a mirror to improve articulation clarity.',
                instructions: 'Sit in front of a mirror. Slowly exaggerate each lip and tongue movement as you say target sounds. Repeat each sound 10 times.',
                goals: 'Improve muscle awareness and precise articulation of consonant sounds.'
            },
            {
                name: 'Tongue Tip Tapping', category: 'Articulation', difficulty: 'Beginner', duration_minutes: 10,
                description: 'Strengthen tongue tip control for clearer /t/, /d/, /n/ sounds.',
                instructions: 'Place tongue tip behind upper teeth. Tap rapidly while voicing /d/. 3 sets of 20 taps.',
                goals: 'Improve alveolar consonant production.'
            },
            {
                name: 'Minimal Pairs Drill', category: 'Articulation', difficulty: 'Intermediate', duration_minutes: 15,
                description: 'Distinguish and produce minimal sound pairs (e.g. pat/bat) to sharpen phoneme accuracy.',
                instructions: 'Read each minimal pair aloud three times. Record yourself and compare with the target.',
                goals: 'Reduce phoneme substitution errors by 50%.'
            },
            {
                name: 'Connected Speech', category: 'Articulation', difficulty: 'Advanced', duration_minutes: 20,
                description: 'Maintain accuracy while linking words together in fast, natural speech.',
                instructions: 'Read a paragraph aloud focusing on smooth transitions. Target rate: 140 wpm.',
                goals: 'Achieve clear articulation at conversational speaking rate.'
            },
            // Fluency
            {
                name: 'Easy Onset Breathing', category: 'Fluency', difficulty: 'Beginner', duration_minutes: 10,
                description: 'Initiate speech using relaxed airflow to reduce stuttering moments.',
                instructions: 'Inhale gently, start voicing with a soft breath onset. Practise on syllables then extend to words.',
                goals: 'Reduce hard glottal attacks and decrease stuttering frequency.'
            },
            {
                name: 'Prolonged Speech', category: 'Fluency', difficulty: 'Intermediate', duration_minutes: 15,
                description: 'Stretch vowel sounds to increase fluency control at a reduced speaking rate.',
                instructions: 'Speak 30% slower, lengthening vowels. Gradually increase rate while maintaining fluency.',
                goals: 'Establish a fluency base rate before shaping to normal speed.'
            },
            {
                name: 'Cancellation Technique', category: 'Fluency', difficulty: 'Advanced', duration_minutes: 20,
                description: 'Recover gracefully after a stutter through deliberate cancellation pauses.',
                instructions: 'After a stutter, pause, relax, then repeat the word using easy onset.',
                goals: 'Reduce anxiety around stuttering and build recovery confidence.'
            },
            // Voice
            {
                name: 'Resonant Voice Hum', category: 'Voice', difficulty: 'Beginner', duration_minutes: 10,
                description: 'Build forward-focused resonance by practising sustained humming sensations.',
                instructions: 'Hum /mmm/ feeling vibrations on lips. Move to /moo/, /me/, /may/. Sustain 5 sec each.',
                goals: 'Improve vocal resonance and reduce strain.'
            },
            {
                name: 'Pitch Glide Scales', category: 'Voice', difficulty: 'Intermediate', duration_minutes: 15,
                description: 'Expand pitch range through smooth glides from low to high and back.',
                instructions: 'On /ah/, slide pitch from lowest to highest comfortable note. 5 reps each direction.',
                goals: 'Increase pitch flexibility and locate optimal pitch range.'
            },
            {
                name: 'Breath Support Phrases', category: 'Voice', difficulty: 'Advanced', duration_minutes: 20,
                description: 'Maintain consistent breath pressure across long phrases for strong projection.',
                instructions: 'Speak a 10-word phrase on one breath with steady volume. Extend phrase length gradually.',
                goals: 'Sustain projection and eliminate voice fade at end of sentences.'
            },
            // Language
            {
                name: 'Naming Categories', category: 'Language', difficulty: 'Beginner', duration_minutes: 10,
                description: 'Quickly name items in a category to build verbal fluency and word-retrieval speed.',
                instructions: 'Set 1-min timer. List as many items in the category as possible. Target: 15 items/min.',
                goals: 'Improve word-retrieval speed and categorical organisation.'
            },
            {
                name: 'Story Retelling', category: 'Language', difficulty: 'Intermediate', duration_minutes: 15,
                description: 'Retell a short story using your own words to practise narrative structure.',
                instructions: 'Listen to a 2-min story once. Retell without notes covering: who, what, when, where, why.',
                goals: 'Strengthen narrative organisation and increase sentence complexity.'
            },
            {
                name: 'Dual-Task Description', category: 'Language', difficulty: 'Advanced', duration_minutes: 20,
                description: 'Describe an image while tapping a rhythm to simulate divided attention.',
                instructions: 'Tap a steady beat on a table while describing a complex picture in full detail.',
                goals: 'Improve language performance under cognitive load — real-world preparedness.'
            },
        ];

        for (const ex of exerciseData) {
            exercises.push(await models.Exercise.create(ex));
        }
        ok(`Created ${exercises.length} exercises`);
        console.log();
    } else {
        warn('Exercise model not found — skipping exercises');
    }

    // ── 2. Therapy sessions ───────────────────────────────────────────────────
    console.log(`${c.bold}📅  Creating therapy sessions…${c.reset}`);
    process.stdout.write('   ');

    const sessions = [];

    for (const patient of patients) {
        const primary = therapists[Math.floor(Math.random() * therapists.length)];
        const secondary = Math.random() > 0.7
            ? therapists[Math.floor(Math.random() * therapists.length)]
            : null;

        const numSessions = Math.floor(Math.random() * 11) + 30;

        for (let i = 0; i < numSessions; i++) {
            const sessionDate = new Date();
            sessionDate.setDate(sessionDate.getDate() - Math.floor(Math.random() * 180));

            const therapist = (secondary && Math.random() > 0.8) ? secondary : primary;
            const aiScore = parseFloat((Math.random() * 0.25 + 0.70).toFixed(2)) * 100;

            const noteTemplates = [
                `[Therapist: ${therapist.full_name}] Patient ${patient.full_name} showed excellent progress. Accuracy improved to ${aiScore.toFixed(0)}%.`,
                `[Therapist: ${therapist.full_name}] Phoneme practice session. AI clarity score: ${aiScore.toFixed(0)}%. Continue current program.`,
                `[Therapist: ${therapist.full_name}] ${patient.full_name} demonstrated strong effort. Fluency: ${aiScore.toFixed(0)}% over baseline.`,
                `[Therapist: ${therapist.full_name}] Voice modulation exercises completed. AI assessment: ${aiScore.toFixed(0)}%.`,
                `[Therapist: ${therapist.full_name}] Pronunciation assessment. Patient achieved ${aiScore.toFixed(0)}% accuracy on target sounds.`,
                `[Therapist: ${therapist.full_name}] Breath control + sustained phonation. Score: ${aiScore.toFixed(0)}%.`,
                `[Therapist: ${therapist.full_name}] Cognitive communication therapy. Patient engagement excellent. AI: ${aiScore.toFixed(0)}%.`,
                `[Therapist: ${therapist.full_name}] Fluency shaping. Disfluencies reduced. Score: ${aiScore.toFixed(0)}%.`,
            ];

            sessions.push(await models.TherapySession.create({
                user_id: patient.id,
                ai_score: aiScore,
                therapist_notes: noteTemplates[Math.floor(Math.random() * noteTemplates.length)],
                created_at: sessionDate,
            }));
        }

        process.stdout.write('.');
    }
    console.log();
    ok(`Created ${sessions.length} therapy sessions`);
    console.log();

    // ── 2a. Messages ──────────────────────────────────────────────────────────
    const messages = [];

    if (models.Message) {
        console.log(`${c.bold}💬  Creating messages…${c.reset}`);

        const aiFb = [
            (s, n) => `Hi ${n}, your AI score this session was ${s}%. Great articulation on the vowel drills — keep it up!`,
            (s, n) => `Session report for ${n}: AI clarity score ${s}%. Consonant blends improved. Focus next session on sustained /s/ sounds.`,
            (s, n) => `${n}, excellent effort today. Your AI analysis shows ${s}% accuracy. I've attached a new breathing exercise to try.`,
            (s, n) => `Feedback for ${n}: ${s}% this session. Noticeable improvement in fluency. Reduce speaking rate slightly during complex phrases.`,
            (s, n) => `Well done ${n}! ${s}% AI score. Your pitch control has improved significantly. Let's work on projection next.`,
        ];

        const textTpl = [
            (n) => `Hi ${n}, just checking in. How are you feeling about the exercises this week?`,
            (n) => `${n}, don't forget to complete your home practice before our next session.`,
            (n) => `Great seeing you today ${n}. Remember to rest your voice for at least an hour after practice.`,
            (n) => `${n}, I've reviewed your recent sessions. You're making excellent progress!`,
        ];

        for (const patient of patients) {
            const patientAssignmentIds = assignments
                .filter(a => a.patient_id === patient.id)
                .map(a => a.therapist_id);
            const patientTherapists = therapists.filter(t => patientAssignmentIds.includes(t.id));
            if (!patientTherapists.length) continue;

            const pTherapist = patientTherapists[0];
            const firstName = patient.full_name.split(' ')[0];

            // 2 AI-feedback messages
            for (let i = 0; i < 2; i++) {
                const s = sessions.find(x => x.user_id === patient.id);
                const score = s ? Math.round(s.ai_score) : Math.floor(Math.random() * 25) + 70;
                const ex = exercises.length ? exercises[Math.floor(Math.random() * exercises.length)] : null;
                const d = new Date();
                d.setDate(d.getDate() - Math.floor(Math.random() * 30));

                messages.push(await models.Message.create({
                    from_id: pTherapist.id,
                    from_role: 'therapist',
                    to_id: patient.id,
                    body: aiFb[i % aiFb.length](score, firstName),
                    message_type: 'ai_feedback',
                    exercise_id: ex?.id ?? null,
                    exercise_name: ex?.name ?? null,
                    ai_score: score,
                    created_at: d,
                }));
            }

            // 1 text check-in (50%)
            if (Math.random() > 0.5) {
                const d = new Date();
                d.setDate(d.getDate() - Math.floor(Math.random() * 14));
                messages.push(await models.Message.create({
                    from_id: pTherapist.id,
                    from_role: 'therapist',
                    to_id: patient.id,
                    body: textTpl[Math.floor(Math.random() * textTpl.length)](firstName),
                    message_type: 'text',
                    exercise_id: null,
                    exercise_name: null,
                    ai_score: null,
                    created_at: d,
                }));
            }

            // 1 exercise assignment
            if (exercises.length) {
                const ex = exercises[Math.floor(Math.random() * exercises.length)];
                const d = new Date();
                d.setDate(d.getDate() - Math.floor(Math.random() * 7));
                messages.push(await models.Message.create({
                    from_id: pTherapist.id,
                    from_role: 'therapist',
                    to_id: patient.id,
                    body: `Hi ${firstName}, I've assigned the "${ex.name}" exercise for home practice. Duration: ${ex.duration_minutes} mins.`,
                    message_type: 'exercise',
                    exercise_id: ex.id,
                    exercise_name: ex.name,
                    ai_score: null,
                    created_at: d,
                }));
            }
        }

        ok(`Created ${messages.length} messages`);
        console.log();
    } else {
        warn('Message model not found — skipping messages');
    }

    // ── 3. Biometric data ─────────────────────────────────────────────────────
    console.log(`${c.bold}🎤  Creating enhanced biometric data for AI training…${c.reset}`);

    const biometricRecords = [];
    const dateStart = new Date(); dateStart.setDate(dateStart.getDate() - 365); // Extended to 1 year
    const dateEnd = new Date();

    // Create multiple biometric records per patient for better AI training
    for (const patient of patients) {
        // Each patient gets 3-8 biometric records over time
        const recordCount = Math.floor(Math.random() * 6) + 3;

        for (let i = 0; i < recordCount; i++) {
            const hasVoice = Math.random() > 0.2; // 80% chance of voice data
            const hasFace = Math.random() > 0.6;  // 40% chance of face data

            // Generate more realistic voice data patterns
            const voiceData = hasVoice ? {
                // Simulated speech analysis features
                frequency_data: Array.from({ length: 128 }, () => Math.random() * 1000).join(','),
                amplitude_data: Array.from({ length: 64 }, () => Math.random() * 100).join(','),
                phoneme_analysis: faker.string.alphanumeric(500),
                pronunciation_score: Math.floor(Math.random() * 40) + 60, // 60-100
                fluency_rating: Math.floor(Math.random() * 5) + 1, // 1-5
                clarity_index: Math.random() * 1,
                breathing_pattern: Array.from({ length: 20 }, () => Math.random() * 10).join(','),
                speech_rate: Math.floor(Math.random() * 50) + 100, // 100-150 WPM
                volume_levels: Array.from({ length: 32 }, () => Math.random() * 80 + 20).join(','),
                emotion_indicators: JSON.stringify({
                    confidence: Math.random(),
                    anxiety: Math.random() * 0.5,
                    engagement: Math.random() * 0.8 + 0.2
                })
            } : null;

            biometricRecords.push(await models.BiometricData.create({
                user_id: patient.id,
                encrypted_voice: hasVoice ? JSON.stringify(voiceData) : null,
                encrypted_face: hasFace ? faker.string.alphanumeric(800) : null, // Smaller face data
                encryption_metadata: {
                    algorithm: 'AES-256-GCM',
                    keyVersion: Math.floor(Math.random() * 5) + 1,
                    encryptedAt: faker.date.between({ from: dateStart, to: dateEnd }).toISOString(),
                    fileSize: hasVoice ? Math.floor(Math.random() * 2_000_000) + 100_000 : 50_000,
                    recordingDuration: hasVoice ? Math.floor(Math.random() * 300) + 30 : 0, // 30-330 seconds
                    sampleRate: hasVoice ? [16000, 22050, 44100][Math.floor(Math.random() * 3)] : 0,
                    channels: hasVoice ? [1, 2][Math.floor(Math.random() * 2)] : 0
                },
                uploaded_at: faker.date.between({ from: dateStart, to: dateEnd }),
            }));
        }
    }

    ok(`Created ${biometricRecords.length} biometric records`);
    console.log();

    // ── 4. Audit logs ─────────────────────────────────────────────────────────
    console.log(`${c.bold}📋  Creating audit logs…${c.reset}`);
    process.stdout.write('   ');

    const auditLogs = [];
    const eventTypes = [
        'user_login', 'user_logout', 'password_change', 'profile_update',
        'session_created', 'session_updated', 'ai_processing_started',
        'ai_processing_completed', 'biometric_upload', 'biometric_access',
        'role_permission_checked', 'api_key_rotated',
        'suspicious_activity_detected', 'failed_login_attempt',
        'data_export', 'session_deleted',
    ];
    const ipPool = ['192.168.1.100', '192.168.1.101', '10.0.0.50', '172.16.0.25', '192.168.2.45'];

    for (let i = 0; i < 1000; i++) {
        const user = users[Math.floor(Math.random() * users.length)];
        const eventType = eventTypes[Math.floor(Math.random() * eventTypes.length)];
        const eventDate = new Date();
        eventDate.setDate(eventDate.getDate() - Math.floor(Math.random() * 60));

        const isSuspicious = eventType === 'suspicious_activity_detected'
            || eventType === 'failed_login_attempt';

        auditLogs.push(await models.AuditLog.create({
            user_id: user.id,
            action: eventType,
            ip_address: ipPool[Math.floor(Math.random() * ipPool.length)],
            details: {
                event_description: faker.lorem.sentence(),
                user_agent: faker.internet.userAgent(),
                request_method: ['GET', 'POST', 'PUT', 'DELETE'][Math.floor(Math.random() * 4)],
                request_url: `/api/v1/${eventType.replace(/_/g, '/')}`,
                response_status: isSuspicious ? [401, 403, 429][Math.floor(Math.random() * 3)] : 200,
                timestamp: eventDate.toISOString(),
                user_role: user.role,
            },
            created_at: eventDate,
        }));

        if ((i + 1) % 100 === 0) process.stdout.write('.');
    }
    console.log();
    ok(`Created ${auditLogs.length} audit log entries`);

    // ── Summary ───────────────────────────────────────────────────────────────
    console.log();
    console.log('  ' + '═'.repeat(60));
    console.log(`  ${c.bold}${c.green}🎉  Database Seeding Complete!${c.reset}`);
    console.log('  ' + '═'.repeat(60));
    console.log();
    console.log(`  ${c.bold}Summary:${c.reset}`);
    console.log(`    • Users          : ${users.length}  (${therapists.length} therapists, ${patients.length} patients, 2 admins)`);
    console.log(`    • Therapy Sessions: ${sessions.length}`);
    console.log(`    • Biometric Records: ${biometricRecords.length}`);
    console.log(`    • Audit Logs     : ${auditLogs.length}`);
    console.log(`    • Assignments    : ${assignments.length}`);
    console.log(`    • Exercises      : ${exercises.length}`);
    console.log(`    • Messages       : ${messages.length}`);
    console.log();
    console.log(`  ${c.bold}Login credentials:${c.reset}`);
    console.log(`    Admin     :  admin@speechtherapy.com      /  AdminPass123!`);
    console.log(`    Therapist :  therapist@speechtherapy.com  /  TherapistPass123!`);
    console.log(`    Patient   :  mark.thompson@speechtherapy.com     /  PatientPass123!`);
    console.log();
    console.log(`  ${c.bold}Enhanced Features:${c.reset}`);
    console.log(`    • Enhanced biometric data for AI training (3-8 records per patient)`);
    console.log(`    • NO facial images seeded by default (use 'npm run db:add-faces' if needed)`);
    console.log(`    • Facial recognition threshold: 10% (very lenient for testing)`);
    console.log(`    • Extended data history: 1 year of biometric records`);
    console.log();
}

// ─── Entry point ──────────────────────────────────────────────────────────────
seedDatabase()
    .then(() => {
        console.log(`  ${c.green}✅  Seeding completed successfully${c.reset}\n`);
        process.exit(0);
    })
    .catch((err) => {
        console.error('\n  ❌  Seeding failed:', err.message);
        if (process.env.NODE_ENV !== 'production') console.error(err.stack);
        process.exit(1);
    });
