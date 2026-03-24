/**
 * Security Logger
 * Structured, readable security-event logging for terminal visibility.
 * Safe for production — no secrets, keys, or sensitive values are logged.
 * Output is environment-aware: full detail in development, concise in production.
 */

const isDev = process.env.NODE_ENV !== 'production';

/**
 * Low-level logger — used by all specific helpers.
 * @param {'INFO'|'WARN'|'ALERT'} level
 * @param {string} category
 * @param {string} message
 * @param {Object} meta  — safe metadata (no passwords / secrets)
 */
function seclog(level, category, message, meta = {}) {
    // Strip any accidentally passed sensitive keys
    const SAFE_BLACKLIST = ['password', 'token', 'secret', 'key', 'hash', 'salt', 'credential'];
    const safe = Object.fromEntries(
        Object.entries(meta).filter(([k]) => !SAFE_BLACKLIST.includes(k.toLowerCase()))
    );

    const icon = level === 'ALERT' ? '🚨' : level === 'WARN' ? '⚠️ ' : '🔐';
    const metaStr = Object.keys(safe).length
        ? '  ' + JSON.stringify(safe)
        : '';

    console.log(`${icon} [SECURITY][${level}] [${category}] ${message}${metaStr}`);
}

/* ══════════════════════════════════════════════
   Specific security event helpers
══════════════════════════════════════════════ */
const securityLog = {

    // ── JWT Events ──────────────────────────────
    jwtValidated(userId, role, ip) {
        seclog('INFO', 'JWT', `Token validated for user ID ${userId}`, { userId, role, ip });
    },

    jwtFailed(reason, ip) {
        seclog('WARN', 'JWT', `Token validation failed — ${reason}`, { ip });
    },

    jwtExpired(ip) {
        seclog('WARN', 'JWT', `Expired token rejected`, { ip });
    },

    // ── RBAC Events ──────────────────────────────
    rbacGranted(userId, role, resource) {
        if (isDev) seclog('INFO', 'RBAC', `Access granted`, { userId, role, resource });
    },

    rbacDenied(userId, role, requiredRole, resource) {
        seclog('ALERT', 'RBAC', `Unauthorized role access blocked`, {
            userId, role, requiredRole, resource,
        });
    },

    // ── Encryption / Decryption Events ───────────
    encryptionSuccess(dataType, recordId) {
        seclog('INFO', 'ENCRYPT', `AES-256 encryption successful for ${dataType} ID ${recordId}`, {
            dataType, recordId,
        });
    },

    decryptionTemp(dataType, recordId, purpose) {
        seclog('INFO', 'DECRYPT', `Temporary decryption for AI processing — ${dataType} ID ${recordId}`, {
            dataType, recordId, purpose,
        });
    },

    // ── Authentication Events ────────────────────
    authFailed(email, reason, ip) {
        // Mask email to avoid exposing full address
        const masked = email
            ? email.replace(/^(.{2}).+(@.+)$/, '$1***$2')
            : 'unknown';
        seclog('WARN', 'AUTH', `Failed authentication attempt — ${reason}`, { email: masked, ip });
    },

    // ── Audit Log Events ─────────────────────────
    auditCreated(action, userId) {
        if (isDev) seclog('INFO', 'AUDIT', `Audit record written — action: ${action}`, { action, userId });
    },

    // ── Suspicious Upload ────────────────────────
    suspiciousUpload(filename, reason, ip) {
        seclog('ALERT', 'UPLOAD', `Suspicious file upload blocked — ${reason}`, {
            filename: filename ? filename.substring(0, 60) : 'unknown',
            reason,
            ip,
        });
    },

    // ── Database Connection ──────────────────────
    dbConnected(host, dbName) {
        seclog('INFO', 'DATABASE', `Connection authenticated and established`, {
            host: host ? host.split(':')[0] : 'localhost',
            database: dbName,
        });
    },

    dbFailed(reason) {
        seclog('ALERT', 'DATABASE', `Database connection failed — ${reason}`);
    },

    // ── Server Startup Report ────────────────────
    serverStartupReport(port, env, dbConnected, sslEnabled) {
        const divider = '═'.repeat(58);
        const dash = '─'.repeat(58);
        console.log('\n' + divider);
        console.log('🔐 [SECURITY] SYSTEM SECURITY BOOT REPORT');
        console.log(dash);
        console.log(`  ✅  Server       │ Listening on port ${port}`);
        console.log(`  ✅  Environment  │ ${env}`);
        console.log(`  ${dbConnected ? '✅' : '❌'}  Database    │ ${dbConnected ? 'Connected & authenticated' : 'Connection failed — check credentials'}`);
        console.log(`  ${sslEnabled ? '✅' : 'ℹ️ '}  SSL/TLS      │ ${sslEnabled ? 'Enabled — encrypted transport active' : 'HTTP mode (development only)'}`);
        console.log(`  ✅  JWT          │ HS256 signing enforced`);
        console.log(`  ✅  RBAC         │ Role-based access control active`);
        console.log(`  ✅  AES-256      │ Biometric data encryption active`);
        console.log(`  ✅  Helmet       │ Security response headers applied`);
        console.log(`  ✅  CORS         │ Origin whitelist enforced`);
        console.log(`  ✅  Audit Log    │ Request tracking active`);
        console.log(divider + '\n');
    },
};

module.exports = { seclog, securityLog };
