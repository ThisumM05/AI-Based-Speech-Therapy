/**
 * migrate-lockout.js
 * ─────────────────────────────────────────────────────────────────
 * Adds the three account-lockout columns to the `users` table.
 * Because speech_user has no ALTER privilege, this script connects
 * as MySQL/MariaDB root to run the DDL.
 *
 * Usage:
 *   node migrate-lockout.js --root-password "YourRootPass"
 *   node migrate-lockout.js                        ← prompts for password
 */

'use strict';

const readline = require('readline');
const { Sequelize } = require('sequelize');
require('dotenv').config();

// ── Arg parser ───────────────────────────────────────────────────
function parseArgs() {
    const args = process.argv.slice(2);
    const map = {};
    for (let i = 0; i < args.length; i += 2) {
        const key = args[i].replace(/^--/, '');
        map[key] = args[i + 1] ?? true;
    }
    return map;
}

// ── Hidden prompt ────────────────────────────────────────────────
function promptHidden(question) {
    return new Promise((resolve) => {
        const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
        process.stdout.write(question);
        process.stdin.setRawMode(true);
        let input = '';
        process.stdin.on('data', (char) => {
            char = char.toString();
            if (char === '\r' || char === '\n') {
                process.stdin.setRawMode(false);
                process.stdout.write('\n');
                rl.close();
                resolve(input);
            } else if (char === '\u0003') {
                process.exit(1);
            } else if (char === '\u007f') {
                input = input.slice(0, -1);
            } else {
                input += char;
                process.stdout.write('*');
            }
        });
    });
}

async function migrate() {
    const args = parseArgs();

    const rootUser = args['root-user'] || 'root';
    const rootPass = args['root-password'] ??
        await promptHidden(`MySQL ${rootUser} password (leave blank for none): `);

    const host = process.env.DB_HOST || 'localhost';
    const port = parseInt(process.env.DB_PORT || '3306', 10);
    const dbName = process.env.DB_NAME || 'secure_speech_therapy';
    const appUser = process.env.DB_USER || 'speech_user';

    const seq = new Sequelize(dbName, rootUser, rootPass || null, {
        host,
        port,
        dialect: 'mariadb',
        logging: false,
    });

    try {
        await seq.authenticate();
        console.log(`✅ Connected as ${rootUser}`);

        const ALTER_SQL =
            'ALTER TABLE users ' +
            'ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER role, ' +
            'ADD COLUMN IF NOT EXISTS failed_login_attempts INT NOT NULL DEFAULT 0 AFTER is_active, ' +
            'ADD COLUMN IF NOT EXISTS locked_until DATETIME NULL DEFAULT NULL AFTER failed_login_attempts';

        await seq.query(ALTER_SQL);
        console.log('✅ Columns added: is_active, failed_login_attempts, locked_until');

        // Grant ALTER to app user for future runs (optional)
        try {
            await seq.query(`GRANT ALTER ON \`${dbName}\`.* TO '${appUser}'@'localhost'`);
            await seq.query('FLUSH PRIVILEGES');
            console.log(`✅ Granted ALTER to ${appUser} for future migrations`);
        } catch (_) { /* not critical */ }

    } catch (e) {
        const msg = e.parent ? e.parent.sqlMessage : e.message;
        if (msg && msg.includes('Duplicate column')) {
            console.log('ℹ️  Columns already exist — nothing to do.');
        } else {
            console.error('❌ Migration failed:', msg || e.message);
            process.exit(1);
        }
    } finally {
        await seq.close();
    }
}

migrate();
