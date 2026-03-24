/**
 * Encryption Utilities Test Suite
 * Tests for the biometric data encryption functions
 */

const {
    encryptBiometricData,
    decryptBiometricData,
    encryptVoiceData,
    decryptVoiceData,
    encryptFaceData,
    decryptFaceData,
    generateEncryptionKey,
    validateMetadata,
    testEncryption
} = require('../utils/encryption');

describe('Encryption Utilities', () => {

    const testData = 'test biometric data for encryption';
    const longTestData = 'x'.repeat(1000); // 1KB test data
    const binaryTestData = Buffer.from('binary data test', 'utf8');

    /**
     * Basic Encryption/Decryption Tests
     */
    describe('Basic Encryption/Decryption', () => {
        it('should encrypt and decrypt text data correctly', () => {
            const encrypted = encryptBiometricData(testData);

            expect(encrypted).toHaveProperty('encryptedData');
            expect(encrypted).toHaveProperty('metadata');
            expect(encrypted.encryptedData).toMatch(/^[A-Za-z0-9+/]+=*$/); // Base64 pattern

            const decrypted = decryptBiometricData(encrypted.encryptedData, encrypted.metadata);
            expect(decrypted.toString('utf8')).toBe(testData);
        });

        it('should encrypt and decrypt binary data correctly', () => {
            const encrypted = encryptBiometricData(binaryTestData);
            const decrypted = decryptBiometricData(encrypted.encryptedData, encrypted.metadata);

            expect(Buffer.compare(decrypted, binaryTestData)).toBe(0);
        });

        it('should handle large data', () => {
            const encrypted = encryptBiometricData(longTestData);
            const decrypted = decryptBiometricData(encrypted.encryptedData, encrypted.metadata);

            expect(decrypted.toString('utf8')).toBe(longTestData);
        });

        it('should produce different encrypted outputs for same input', () => {
            const encrypted1 = encryptBiometricData(testData);
            const encrypted2 = encryptBiometricData(testData);

            // Should be different due to random salt and IV
            expect(encrypted1.encryptedData).not.toBe(encrypted2.encryptedData);

            // But both should decrypt to the same value
            const decrypted1 = decryptBiometricData(encrypted1.encryptedData, encrypted1.metadata);
            const decrypted2 = decryptBiometricData(encrypted2.encryptedData, encrypted2.metadata);

            expect(decrypted1.toString('utf8')).toBe(testData);
            expect(decrypted2.toString('utf8')).toBe(testData);
        });
    });

    /**
     * Voice Data Encryption Tests
     */
    describe('Voice Data Encryption', () => {
        it('should encrypt and decrypt voice data', () => {
            const voiceData = 'voice data sample';
            const encrypted = encryptVoiceData(voiceData);

            expect(encrypted.metadata.dataType).toBe('voice');

            const decrypted = decryptVoiceData(encrypted.encryptedData, encrypted.metadata);
            expect(decrypted.toString('utf8')).toBe(voiceData);
        });

        it('should reject non-voice metadata in decryption', () => {
            const voiceData = 'voice data';
            const encrypted = encryptVoiceData(voiceData);
            encrypted.metadata.dataType = 'face'; // Change type

            expect(() => {
                decryptVoiceData(encrypted.encryptedData, encrypted.metadata);
            }).toThrow('not voice data');
        });
    });

    /**
     * Face Data Encryption Tests
     */
    describe('Face Data Encryption', () => {
        it('should encrypt and decrypt face data', () => {
            const faceData = 'face data sample';
            const encrypted = encryptFaceData(faceData);

            expect(encrypted.metadata.dataType).toBe('face');

            const decrypted = decryptFaceData(encrypted.encryptedData, encrypted.metadata);
            expect(decrypted.toString('utf8')).toBe(faceData);
        });

        it('should reject non-face metadata in decryption', () => {
            const faceData = 'face data';
            const encrypted = encryptFaceData(faceData);
            encrypted.metadata.dataType = 'voice'; // Change type

            expect(() => {
                decryptFaceData(encrypted.encryptedData, encrypted.metadata);
            }).toThrow('not face data');
        });
    });

    /**
     * Metadata Tests
     */
    describe('Encryption Metadata', () => {
        it('should include proper metadata', () => {
            const encrypted = encryptBiometricData(testData);
            const metadata = encrypted.metadata;

            expect(metadata).toHaveProperty('algorithm');
            expect(metadata).toHaveProperty('keyIterations');
            expect(metadata).toHaveProperty('ivLength');
            expect(metadata).toHaveProperty('saltLength');
            expect(metadata).toHaveProperty('tagLength');
            expect(metadata).toHaveProperty('encryptedAt');
            expect(metadata).toHaveProperty('dataSize');
            expect(metadata).toHaveProperty('encryptedSize');

            expect(metadata.algorithm).toBe('aes-256-gcm');
            expect(typeof metadata.keyIterations).toBe('number');
            expect(typeof metadata.dataSize).toBe('number');
        });

        it('should validate metadata correctly', () => {
            const encrypted = encryptBiometricData(testData);
            const validMetadata = encrypted.metadata;

            expect(validateMetadata(validMetadata)).toBe(true);
            expect(validateMetadata({})).toBe(false);
            expect(validateMetadata(null)).toBe(false);
            expect(validateMetadata('not an object')).toBe(false);
        });
    });

    /**
     * Error Handling Tests
     */
    describe('Error Handling', () => {
        it('should reject null/empty data for encryption', () => {
            expect(() => encryptBiometricData(null)).toThrow();
            expect(() => encryptBiometricData('')).toThrow();
            expect(() => encryptVoiceData(null)).toThrow();
            expect(() => encryptFaceData('')).toThrow();
        });

        it('should reject null/empty data for decryption', () => {
            const encrypted = encryptBiometricData(testData);

            expect(() => decryptBiometricData(null, encrypted.metadata)).toThrow();
            expect(() => decryptBiometricData('', encrypted.metadata)).toThrow();
            expect(() => decryptBiometricData(encrypted.encryptedData, null)).toThrow();
        });

        it('should reject invalid encrypted data format', () => {
            const encrypted = encryptBiometricData(testData);

            expect(() => {
                decryptBiometricData('invalid-base64!@#', encrypted.metadata);
            }).toThrow();

            expect(() => {
                decryptBiometricData('dGVzdA==', encrypted.metadata); // Too short
            }).toThrow();
        });

        it('should reject unsupported algorithm', () => {
            const encrypted = encryptBiometricData(testData);
            encrypted.metadata.algorithm = 'unsupported-algorithm';

            expect(() => {
                decryptBiometricData(encrypted.encryptedData, encrypted.metadata);
            }).toThrow('Unsupported encryption algorithm');
        });

        it('should reject corrupted encrypted data', () => {
            const encrypted = encryptBiometricData(testData);

            // Corrupt the encrypted data
            const corruptedData = encrypted.encryptedData.slice(0, -10) + 'CORRUPTED';

            expect(() => {
                decryptBiometricData(corruptedData, encrypted.metadata);
            }).toThrow();
        });
    });

    /**
     * Key Generation Tests
     */
    describe('Key Generation', () => {
        it('should generate valid encryption keys', () => {
            const key = generateEncryptionKey();

            expect(typeof key).toBe('string');
            expect(key.length).toBe(64); // 32 bytes = 64 hex characters
            expect(key).toMatch(/^[0-9a-f]{64}$/); // Hex pattern
        });

        it('should generate unique keys', () => {
            const key1 = generateEncryptionKey();
            const key2 = generateEncryptionKey();

            expect(key1).not.toBe(key2);
        });
    });

    /**
     * Built-in Test Function
     */
    describe('Built-in Test Function', () => {
        it('should pass its own test', () => {
            expect(testEncryption()).toBe(true);
        });

        it('should pass test with custom data', () => {
            expect(testEncryption('custom test data')).toBe(true);
        });
    });

    /**
     * Performance Tests
     */
    describe('Performance', () => {
        it('should encrypt and decrypt within reasonable time', () => {
            const largeData = 'x'.repeat(100000); // 100KB

            const startTime = Date.now();
            const encrypted = encryptBiometricData(largeData);
            const encryptTime = Date.now() - startTime;

            const decryptStart = Date.now();
            const decrypted = decryptBiometricData(encrypted.encryptedData, encrypted.metadata);
            const decryptTime = Date.now() - decryptStart;

            // Should complete within reasonable time (adjust as needed)
            expect(encryptTime).toBeLessThan(5000); // 5 seconds
            expect(decryptTime).toBeLessThan(5000); // 5 seconds

            expect(decrypted.toString('utf8')).toBe(largeData);
        });
    });

});