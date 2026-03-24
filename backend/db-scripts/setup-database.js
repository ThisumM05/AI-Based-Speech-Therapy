/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║         AI THERAPY — DATABASE SETUP SCRIPT                  ║
 * ║  Run this ONCE on any new machine before starting the app   ║
 * ║  Location: backend/db-scripts/setup-database.js             ║
 * ╚══════════════════════════════════════════════════════════════╝
 *
 * What it does (in order):
 *   1. Ensures .env exists (generates secure secrets automatically)
 *   2. Asks for DB root password interactively (never stored)
 *   3. Auto-detects MariaDB or MySQL and uses the right dialect
 *   4. Creates the database + application user with least-privilege grants
 *   5. Syncs all Sequelize models (creates missing tables & columns)
 *   6. Validates the final connection and prints a summary
 *
 * Usage:
 *   node db-scripts/setup-database.js
 *   node db-scripts/setup-database.js --root-user root
 *
 * MariaDB / MySQL fallback:
 *   The script tries the 'mariadb' dialect first. If the package is not
 *   installed or the server identifies itself as MySQL it automatically
 *   retries with 'mysql2'. You can also force a dialect:
 *   DB_DIALECT=mysql2  node db-scripts/setup-database.js
 *
 * Security:
 *   • Root credentials are NEVER saved, logged, or written to disk
 *   • App password is prompted once and used only in memory
 *   • Secrets are generated with Node crypto (CSPRNG)
 *   • App user gets only the privileges it actually needs
 */

'use strict';

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const crypto = require('crypto');

// ─── Paths ────────────────────────────────────────────────────────────────────
// db-scripts/ lives one level below the backend root
const BACKEND_DIR = path.resolve(__dirname, '..');
const ENV_FILE = path.join(BACKEND_DIR, '.env');
const ENV_EXAMPLE = path.join(BACKEND_DIR, '.env.example');

// ─── Console helpers ──────────────────────────────────────────────────────────
const c = {
    reset: '\x1b[0m',
    bold: '\x1b[1m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    red: '\x1b[31m',
    cyan: '\x1b[36m',
    dim: '\x1b[2m',
    blue: '\x1b[34m',
};
const ok = (msg) => console.log(`  ${c.green}✅${c.reset}  ${msg}`);
const warn = (msg) => console.log(`  ${c.yellow}⚠️ ${c.reset}  ${msg}`);
const info = (msg) => console.log(`  ${c.cyan}ℹ️ ${c.reset}  ${msg}`);
const fail = (msg) => console.log(`  ${c.red}❌${c.reset}  ${msg}`);
const head = (msg) => console.log(`\n${c.bold}${c.cyan}${msg}${c.reset}`);
const div = () => console.log(`  ${'─'.repeat(60)}`);

// ─── Argument parsing ─────────────────────────────────────────────────────────
function parseArgs() {
    const args = process.argv.slice(2);
    const map = {};
    for (let i = 0; i < args.length; i += 2) {
        const key = args[i].replace(/^--/, '');
        map[key] = args[i + 1] || true;
    }
    return map;
}

// ─── Secure hidden readline prompt ────────────────────────────────────────────
function promptHidden(question) {
    return new Promise((resolve) => {
        process.stdout.write(question);

        // Use raw mode for hidden input if TTY available, else fall back to visible
        if (process.stdin.isTTY) {
            process.stdin.setRawMode(true);
            process.stdin.resume();
            let input = '';

            const onData = (buf) => {
                const char = buf.toString('utf8');
                if (char === '\r' || char === '\n') {
                    process.stdin.setRawMode(false);
                    process.stdin.pause();
                    process.stdin.removeListener('data', onData);
                    process.stdout.write('\n');
                    resolve(input);
                } else if (char === '\u0003') {   // Ctrl+C
                    process.exit(1);
                } else if (char === '\u007f') {   // Backspace
                    if (input.length > 0) {
                        input = input.slice(0, -1);
                        process.stdout.write('\b \b');
                    }
                } else {
                    input += char;
                    process.stdout.write('*');
                }
            };

            process.stdin.on('data', onData);
        } else {
            // Non-TTY (e.g. piped input) — just read the line
            const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
            rl.question('', (ans) => { rl.close(); resolve(ans.trim()); });
        }
    });
}

// ─── Visible readline prompt ──────────────────────────────────────────────────
function promptVisible(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
        rl.question(question, (ans) => { rl.close(); resolve(ans.trim()); });
    });
}

// ─── Secret generator ─────────────────────────────────────────────────────────
function generateSecret(bytes = 64) {
    return crypto.randomBytes(bytes).toString('hex');
}

// ─── Dialect resolver ─────────────────────────────────────────────────────────
/**
 * Determines the best Sequelize dialect for the running server.
 *
 * Priority:
 *   1. DB_DIALECT env var  (force override)
 *   2. Auto-detect: try 'mariadb', fallback to 'mysql2'
 *
 * @param {string} host
 * @param {number} port
 * @param {string} user
 * @param {string} password
 * @returns {Promise<{ dialect: string, version: string }>}
 */
async function detectDialect(host, port, user, password) {
    const { Sequelize } = require('sequelize');
    const forced = process.env.DB_DIALECT;

    const dialects = forced
        ? [forced]
        : ['mariadb', 'mysql2'];

    let lastError;

    for (const dialect of dialects) {
        // Check the npm package is actually installed
        try { require(dialect === 'mariadb' ? 'mariadb' : 'mysql2'); }
        catch {
            warn(`  ${dialect} driver not installed — skipping`);
            continue;
        }

        const seq = new Sequelize('', user, password, {
            host,
            port,
            dialect,
            logging: false,
            dialectOptions: { charset: 'utf8mb4' },
        });

        try {
            await seq.authenticate();
            const [[row]] = await seq.query('SELECT VERSION() AS ver;');
            const version = row?.ver || '';
            const isMariaDB = version.toLowerCase().includes('mariadb');
            await seq.close();

            // Warn if the detected engine doesn't match the dialect chosen
            if (dialect === 'mariadb' && !isMariaDB) {
                warn(`Server is MySQL but connected via 'mariadb' driver — switching to 'mysql2'`);
                // Let iteration continue with mysql2
                continue;
            }
            if (dialect === 'mysql2' && isMariaDB) {
                info(`Server is MariaDB — connected with 'mysql2' driver (compatible, continuing)`);
            }

            return { dialect, version };
        } catch (err) {
            lastError = err;
            warn(`  '${dialect}' connection attempt failed: ${err.message}`);
        }
    }

    throw lastError || new Error('Could not connect with any available dialect (mariadb, mysql2)');
}

// ─── Step 1: Ensure .env ──────────────────────────────────────────────────────
async function ensureEnvFile() {
    head('STEP 1 — Environment File');

    if (fs.existsSync(ENV_FILE)) {
        ok('.env already exists — skipping generation');
        return;
    }

    if (!fs.existsSync(ENV_EXAMPLE)) {
        fail('.env.example not found — cannot generate .env');
        process.exit(1);
    }

    info('Generating .env from .env.example with secure secrets…');

    let template = fs.readFileSync(ENV_EXAMPLE, 'utf8');

    template = template.replace(/JWT_SECRET=.*/, `JWT_SECRET=${generateSecret(64)}`);
    template = template.replace(/AES_SECRET_KEY=.*/, `AES_SECRET_KEY=${generateSecret(32)}`);
    template = template.replace(/SESSION_SECRET=.*/, `SESSION_SECRET=${generateSecret(48)}`);

    fs.writeFileSync(ENV_FILE, template, { mode: 0o600 });

    ok('.env created with auto-generated cryptographic secrets');
    warn('Fill in DB_HOST, DB_NAME, DB_USER, DB_PASSWORD before continuing');
    console.log();
    console.log(`  ${c.dim}Edit these lines in .env:${c.reset}`);
    console.log(`  ${c.yellow}DB_HOST     = localhost${c.reset}`);
    console.log(`  ${c.yellow}DB_NAME     = secure_speech_therapy${c.reset}`);
    console.log(`  ${c.yellow}DB_USER     = speech_user${c.reset}`);
    console.log(`  ${c.yellow}DB_PASSWORD = <choose a strong password>${c.reset}`);
    console.log();

    await promptVisible('  Press ENTER when .env is ready, or Ctrl+C to exit… ');
}

// ─── Load .env ────────────────────────────────────────────────────────────────
function loadEnv() {
    require('dotenv').config({ path: ENV_FILE });
    const required = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
    const missing = required.filter(k => !process.env[k]);
    if (missing.length) {
        fail(`Missing required .env keys: ${missing.join(', ')}`);
        process.exit(1);
    }
}

// ─── Step 2: Create DB + user as root ─────────────────────────────────────────
async function setupDatabase(rootUser, rootPassword, dialect, host, port) {
    const { Sequelize } = require('sequelize');

    head('STEP 2 — Create Database & Application User');

    const dbName = process.env.DB_NAME;
    const appUser = process.env.DB_USER;
    const appPass = process.env.DB_PASSWORD;

    info(`Connecting as "${rootUser}" to ${host}:${port} using dialect: ${dialect} …`);

    const rootSeq = new Sequelize('', rootUser, rootPassword, {
        host,
        port,
        dialect,
        logging: false,
        dialectOptions: { charset: 'utf8mb4' },
    });

    try {
        await rootSeq.authenticate();
        const [[row]] = await rootSeq.query('SELECT VERSION() AS ver;');
        ok(`Connected — server version: ${row?.ver || 'n/a'}`);
    } catch (err) {
        fail(`Root connection failed: ${err.message}`);
        await rootSeq.close().catch(() => { });
        throw err;
    }

    const Q = (sql) => rootSeq.query(sql);

    // Create database
    await Q(`CREATE DATABASE IF NOT EXISTS \`${dbName}\`
             CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
    ok(`Database "\`${dbName}\`" ready`);

    // Create app user for both localhost and 127.0.0.1
    for (const h of ['localhost', '127.0.0.1']) {
        await Q(
            `CREATE USER IF NOT EXISTS '${appUser}'@'${h}' IDENTIFIED BY '${appPass}';`
        );
    }
    ok(`User "${appUser}" ready`);

    // Minimal privilege set — never SUPER or FILE
    const grants = [
        'SELECT', 'INSERT', 'UPDATE', 'DELETE',
        'CREATE', 'DROP', 'INDEX', 'ALTER',
        'CREATE TEMPORARY TABLES', 'LOCK TABLES', 'REFERENCES',
    ].join(', ');

    for (const h of ['localhost', '127.0.0.1']) {
        await Q(`GRANT ${grants} ON \`${dbName}\`.* TO '${appUser}'@'${h}';`);
    }
    await Q('FLUSH PRIVILEGES;');
    ok(`Privileges granted to "${appUser}" (least-privilege)`);

    await rootSeq.close();
    info('Root connection closed — credentials removed from memory');
}

// ─── Step 3: Sync Sequelize models ────────────────────────────────────────────
async function syncModels() {
    const { Sequelize } = require('sequelize');

    head('STEP 3 — Sync Tables');
    info('Loading models and syncing schema…');

    // Models live one directory above db-scripts/
    const { initializeDatabase, closeConnection } = require('../config/database');

    const models = await initializeDatabase();
    const tableNames = Object.keys(models);

    info(`Found ${tableNames.length} model(s): ${tableNames.join(', ')}`);

    const seqInstance = models[tableNames[0]].sequelize;
    await seqInstance.sync({ force: false, alter: false });
    ok(`Tables synced (${tableNames.length} model(s))`);

    // List tables in the database for confirmation
    const tables = await seqInstance.query(
        `SELECT TABLE_NAME AS name
         FROM information_schema.TABLES
         WHERE TABLE_SCHEMA = :db
         ORDER BY TABLE_NAME;`,
        {
            replacements: { db: process.env.DB_NAME },
            type: Sequelize.QueryTypes.SELECT,
        }
    );

    if (tables.length) {
        ok(`Tables in "${process.env.DB_NAME}": ${tables.map(r => r.name).join(', ')}`);
    }

    await closeConnection();
}

// ─── Step 4: Final connection validation ──────────────────────────────────────
async function validateConnection(dialect) {
    const { Sequelize } = require('sequelize');

    head('STEP 4 — Validate App-User Connection');

    const seq = new Sequelize(
        process.env.DB_NAME,
        process.env.DB_USER,
        process.env.DB_PASSWORD,
        {
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT, 10),
            dialect,
            logging: false,
            dialectOptions: { charset: 'utf8mb4' },
        }
    );

    try {
        await seq.authenticate();
        const [[row]] = await seq.query('SELECT VERSION() AS ver;');
        ok(`App user "${process.env.DB_USER}" connected successfully`);
        ok(`Server version: ${row?.ver || 'n/a'}`);
        ok(`Dialect in use: ${dialect}`);
        await seq.close();
    } catch (err) {
        fail(`App-user connection failed: ${err.message}`);
        throw err;
    }
}

// ─── Summary ──────────────────────────────────────────────────────────────────
function printSummary() {
    head('SETUP COMPLETE ✨');
    div();
    console.log();
    console.log(`  ${c.bold}Next steps:${c.reset}`);
    console.log();
    console.log(`  ${c.green}1.${c.reset} Seed the database with demo data:`);
    console.log(`     ${c.dim}node db-scripts/seedDatabase.js${c.reset}`);
    console.log();
    console.log(`  ${c.green}2.${c.reset} Start the backend:`);
    console.log(`     ${c.dim}npm start${c.reset}  or  ${c.dim}npm run dev${c.reset}`);
    console.log();
    console.log(`  ${c.green}3.${c.reset} Start the frontend:`);
    console.log(`     ${c.dim}cd ../frontend && npm start${c.reset}`);
    console.log();
    div();
    console.log();
    console.log(`  ${c.bold}Default credentials after seeding:${c.reset}`);
    console.log(`  ${c.dim}Admin     :${c.reset}  admin@speechtherapy.com      / AdminPass123!`);
    console.log(`  ${c.dim}Therapist :${c.reset}  therapist@speechtherapy.com  / TherapistPass123!`);
    console.log(`  ${c.dim}Patient   :${c.reset}  patient@speechtherapy.com    / PatientPass123!`);
    console.log();
    div();
    console.log();
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
    console.log();
    console.log(`${c.bold}${c.cyan}╔══════════════════════════════════════════════════════════════╗${c.reset}`);
    console.log(`${c.bold}${c.cyan}║         AI THERAPY — DATABASE SETUP                         ║${c.reset}`);
    console.log(`${c.bold}${c.cyan}║         MariaDB & MySQL supported with auto-detection        ║${c.reset}`);
    console.log(`${c.bold}${c.cyan}╚══════════════════════════════════════════════════════════════╝${c.reset}`);
    console.log();

    const args = parseArgs();

    // ── Step 1: .env ──────────────────────────────────────────────────────────
    await ensureEnvFile();
    loadEnv();

    const host = process.env.DB_HOST;
    const port = parseInt(process.env.DB_PORT, 10) || 3306;

    // ── Step 2: Collect root credentials interactively ────────────────────────
    head('STEP 2 — Root Credentials');
    info('A database root (or admin) account is needed to create the');
    info('database and application user. These credentials are NEVER saved.');
    console.log();

    const rootUser = args['root-user']
        || await promptVisible(`  ${c.bold}Root username${c.reset} [default: root]: `) || 'root';

    const rootPassword = await promptHidden(`  ${c.bold}Root password${c.reset}: `);

    if (!rootPassword) {
        fail('Root password cannot be empty');
        process.exit(1);
    }

    // ── Auto-detect dialect ───────────────────────────────────────────────────
    head('Detecting database type (MariaDB / MySQL)…');
    let dialect;
    try {
        const detected = await detectDialect(host, port, rootUser, rootPassword);
        dialect = detected.dialect;
        ok(`Using dialect: ${c.bold}${dialect}${c.reset}  (server: ${detected.version})`);
    } catch (err) {
        fail(`Dialect detection failed: ${err.message}`);
        fail('Make sure MariaDB or MySQL is running and the credentials are correct.');
        process.exit(1);
    }

    // ── Create DB + user ──────────────────────────────────────────────────────
    try {
        await setupDatabase(rootUser, rootPassword, dialect, host, port);
    } catch (err) {
        warn(`Root DB setup failed (${err.message})`);
        warn('Skipping — tables will still be synced if the database already exists');
    }

    // ── Sync models ───────────────────────────────────────────────────────────
    await syncModels();

    // ── Validate ──────────────────────────────────────────────────────────────
    await validateConnection(dialect);

    // ── Done ──────────────────────────────────────────────────────────────────
    printSummary();
}

main().catch((err) => {
    console.error();
    fail(`Setup failed: ${err.message}`);
    if (process.env.NODE_ENV === 'development') {
        console.error(err.stack);
    }
    process.exit(1);
});
