const crypto = require('crypto');
const config = require('../config');

/**
 * Encryption Utilities for Biometric Data
 * Uses AES-256-GCM encryption for secure data protection
 */

// Constants
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // For GCM, this is 12-16 bytes
const SALT_LENGTH = 64; // Salt for key derivation
const TAG_LENGTH = 16; // Authentication tag length
const KEY_ITERATIONS = 100000; // PBKDF2 iterations

/**
 * Get encryption key from environment variable
 * @returns {Buffer} Encryption key buffer
 */
function getEncryptionKey() {
    const keyHex = config.security.aesSecretKey;
    if (!keyHex) {
        throw new Error('AES_SECRET_KEY not configured in environment');
    }

    const keyBuffer = Buffer.from(keyHex, 'hex');
    if (keyBuffer.length !== 32) {
        throw new Error('AES_SECRET_KEY must be exactly 32 bytes (64 hex characters)');
    }

    return keyBuffer;
}

/**
 * Derive encryption key using PBKDF2
 * @param {Buffer} masterKey - Master encryption key
 * @param {Buffer} salt - Random salt
 * @returns {Buffer} Derived key
 */
function deriveKey(masterKey, salt) {
    return crypto.pbkdf2Sync(masterKey, salt, KEY_ITERATIONS, 32, 'sha256');
}

/**
 * Encrypt biometric data
 * @param {string|Buffer} data - Data to encrypt
 * @returns {Object} Encrypted data object with metadata
 */
function encryptBiometricData(data) {
    try {
        if (!data) {
            throw new Error('Data cannot be null or empty');
        }

        // Convert data to buffer if it's a string
        const dataBuffer = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');

        // Generate random salt and IV
        const salt = crypto.randomBytes(SALT_LENGTH);
        const iv = crypto.randomBytes(IV_LENGTH);

        // Derive encryption key
        const masterKey = getEncryptionKey();
        const derivedKey = deriveKey(masterKey, salt);

        // Create cipher  (createCipheriv required in Node ≥ 22; createCipher removed)
        const cipher = crypto.createCipheriv(ALGORITHM, derivedKey, iv);

        // Encrypt data – must capture BOTH update() and final() output
        const encryptedUpdate = cipher.update(dataBuffer);
        const encryptedFinal = cipher.final();
        const encrypted = Buffer.concat([encryptedUpdate, encryptedFinal]);

        // Get authentication tag
        const authTag = cipher.getAuthTag();

        // Combine all components
        const result = Buffer.concat([salt, iv, authTag, encrypted]);

        // Create metadata
        const metadata = {
            algorithm: ALGORITHM,
            keyIterations: KEY_ITERATIONS,
            ivLength: IV_LENGTH,
            saltLength: SALT_LENGTH,
            tagLength: TAG_LENGTH,
            encryptedAt: new Date().toISOString(),
            dataSize: dataBuffer.length,
            encryptedSize: result.length
        };

        return {
            encryptedData: result.toString('base64'),
            metadata: metadata
        };

    } catch (error) {
        console.error('❌ Encryption error:', error.message);
        throw new Error(`Failed to encrypt biometric data: ${error.message}`);
    }
}

/**
 * Decrypt biometric data
 * @param {string} encryptedData - Base64 encoded encrypted data
 * @param {Object} metadata - Encryption metadata
 * @returns {Buffer} Decrypted data
 */
function decryptBiometricData(encryptedData, metadata) {
    try {
        if (!encryptedData) {
            throw new Error('Encrypted data cannot be null or empty');
        }

        if (!metadata) {
            throw new Error('Encryption metadata is required for decryption');
        }

        // Validate metadata
        if (metadata.algorithm !== ALGORITHM) {
            throw new Error(`Unsupported encryption algorithm: ${metadata.algorithm}`);
        }

        // Convert from base64
        const combinedBuffer = Buffer.from(encryptedData, 'base64');

        // Extract components
        const saltLength = metadata.saltLength || SALT_LENGTH;
        const ivLength = metadata.ivLength || IV_LENGTH;
        const tagLength = metadata.tagLength || TAG_LENGTH;

        if (combinedBuffer.length < saltLength + ivLength + tagLength) {
            throw new Error('Invalid encrypted data format');
        }

        const salt = combinedBuffer.subarray(0, saltLength);
        const iv = combinedBuffer.subarray(saltLength, saltLength + ivLength);
        const authTag = combinedBuffer.subarray(saltLength + ivLength, saltLength + ivLength + tagLength);
        const encrypted = combinedBuffer.subarray(saltLength + ivLength + tagLength);

        // Derive decryption key
        const masterKey = getEncryptionKey();
        const derivedKey = deriveKey(masterKey, salt);

        // Create decipher  (createDecipheriv required in Node ≥ 22)
        const decipher = crypto.createDecipheriv(ALGORITHM, derivedKey, iv);
        decipher.setAuthTag(authTag);

        // Decrypt data – must capture BOTH update() and final() output
        const decryptedUpdate = decipher.update(encrypted);
        const decryptedFinal = decipher.final();
        const decrypted = Buffer.concat([decryptedUpdate, decryptedFinal]);

        return decrypted;

    } catch (error) {
        console.error('❌ Decryption error:', error.message);
        throw new Error(`Failed to decrypt biometric data: ${error.message}`);
    }
}

/**
 * Encrypt voice data specifically
 * @param {string|Buffer} voiceData - Voice data to encrypt
 * @returns {Object} Encrypted voice data and metadata
 */
function encryptVoiceData(voiceData) {
    if (!voiceData) {
        throw new Error('Voice data cannot be null or empty');
    }

    const result = encryptBiometricData(voiceData);
    result.metadata.dataType = 'voice';

    return result;
}

/**
 * Decrypt voice data specifically
 * @param {string} encryptedData - Base64 encoded encrypted voice data
 * @param {Object} metadata - Encryption metadata
 * @returns {Buffer} Decrypted voice data
 */
function decryptVoiceData(encryptedData, metadata) {
    if (metadata && metadata.dataType !== 'voice') {
        throw new Error('Metadata indicates this is not voice data');
    }

    return decryptBiometricData(encryptedData, metadata);
}

/**
 * Encrypt face data specifically
 * @param {string|Buffer} faceData - Face data to encrypt
 * @returns {Object} Encrypted face data and metadata
 */
function encryptFaceData(faceData) {
    if (!faceData) {
        throw new Error('Face data cannot be null or empty');
    }

    const result = encryptBiometricData(faceData);
    result.metadata.dataType = 'face';

    return result;
}

/**
 * Decrypt face data specifically
 * @param {string} encryptedData - Base64 encoded encrypted face data
 * @param {Object} metadata - Encryption metadata
 * @returns {Buffer} Decrypted face data
 */
function decryptFaceData(encryptedData, metadata) {
    if (metadata && metadata.dataType !== 'face') {
        throw new Error('Metadata indicates this is not face data');
    }

    return decryptBiometricData(encryptedData, metadata);
}

/**
 * Generate a random encryption key (for initial setup)
 * @returns {string} Hex-encoded 32-byte key
 */
function generateEncryptionKey() {
    return crypto.randomBytes(32).toString('hex');
}

/**
 * Validate encryption metadata
 * @param {Object} metadata - Encryption metadata to validate
 * @returns {boolean} True if metadata is valid
 */
function validateMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') {
        return false;
    }

    const requiredFields = ['algorithm', 'keyIterations', 'ivLength', 'saltLength', 'tagLength'];
    return requiredFields.every(field => metadata.hasOwnProperty(field));
}

/**
 * Test encryption/decryption functionality
 * @param {string} testData - Test data to encrypt and decrypt
 * @returns {boolean} True if test passes
 */
function testEncryption(testData = 'test biometric data') {
    try {
        console.log('🧪 Testing encryption utilities...');

        // Test encryption
        const encrypted = encryptBiometricData(testData);
        console.log('✅ Encryption successful');

        // Test decryption
        const decrypted = decryptBiometricData(encrypted.encryptedData, encrypted.metadata);
        const decryptedString = decrypted.toString('utf8');

        // Verify data integrity
        if (decryptedString === testData) {
            console.log('✅ Decryption successful - data integrity verified');
            return true;
        } else {
            console.error('❌ Data integrity check failed');
            return false;
        }

    } catch (error) {
        console.error('❌ Encryption test failed:', error.message);
        return false;
    }
}

module.exports = {
    encryptBiometricData,
    decryptBiometricData,
    encryptVoiceData,
    decryptVoiceData,
    encryptFaceData,
    decryptFaceData,
    generateEncryptionKey,
    validateMetadata,
    testEncryption
};