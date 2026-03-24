/**
 * Account Lockout Configuration
 * Stores lockout settings in memory with file-based persistence.
 * Changes take effect immediately (real-time) for all subsequent login attempts.
 */

const fs = require('fs');
const path = require('path');

const SETTINGS_FILE = path.join(__dirname, 'lockout.settings.json');

const DEFAULTS = {
    maxFailedAttempts: 3,      // Lock after N consecutive failures
    lockoutDurationMinutes: 5, // Auto-unlock after N minutes (0 = never auto-unlock)
};

// Load persisted settings or fall back to defaults
let _settings = { ...DEFAULTS };

try {
    if (fs.existsSync(SETTINGS_FILE)) {
        const raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
        _settings = { ...DEFAULTS, ...JSON.parse(raw) };
    }
} catch {
    _settings = { ...DEFAULTS };
}

function getSettings() {
    return { ..._settings };
}

function updateSettings(patch) {
    _settings = { ..._settings, ...patch };
    try {
        fs.writeFileSync(SETTINGS_FILE, JSON.stringify(_settings, null, 2), 'utf8');
    } catch (e) {
        console.error('⚠️  Could not persist lockout settings:', e.message);
    }
    return { ..._settings };
}

module.exports = { getSettings, updateSettings, DEFAULTS };
