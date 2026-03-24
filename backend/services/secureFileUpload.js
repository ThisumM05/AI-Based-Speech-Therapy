/**
 * Secure File Upload Service with AES Encryption
 * Handles biometric data uploads with encryption and secure storage
 */

const multer = require('multer');
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const { encrypt, decrypt } = require('../utils/encryption');

class SecureFileUploadService {
    constructor() {
        this.uploadDir = path.join(__dirname, '../uploads');
        this.tempDir = path.join(__dirname, '../temp');
        this.encryptedDir = path.join(__dirname, '../encrypted');

        this.initializeDirectories();
        this.setupMulter();
    }

    async initializeDirectories() {
        try {
            // Create required directories if they don't exist
            await fs.mkdir(this.uploadDir, { recursive: true });
            await fs.mkdir(this.tempDir, { recursive: true });
            await fs.mkdir(this.encryptedDir, { recursive: true });

            console.log('✅ File upload directories initialized');
        } catch (error) {
            console.error('❌ Error creating upload directories:', error.message);
            throw error;
        }
    }

    setupMulter() {
        // Temporary storage for processing before encryption
        const tempStorage = multer.diskStorage({
            destination: (req, file, cb) => {
                cb(null, this.tempDir);
            },
            filename: (req, file, cb) => {
                // Generate unique filename with timestamp and random string
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                const extension = path.extname(file.originalname);
                cb(null, `temp-${uniqueSuffix}${extension}`);
            }
        });

        // File filter for allowed types
        const fileFilter = (req, file, cb) => {
            const allowedMimes = [
                'audio/wav',
                'audio/mpeg',
                'audio/mp3',
                'audio/ogg',
                'audio/webm',
                'audio/mp4',   // Safari / Firefox fallback
                'video/mp4',
                'video/webm',
                'video/quicktime',
                'image/jpeg',
                'image/png',
                'image/webp',
                'application/json' // For biometric metadata
            ];

            // Strip codec parameters (e.g. "audio/webm;codecs=opus" → "audio/webm")
            // so browser-supplied MIME types with codec info still match
            const baseMime = (file.mimetype || '').split(';')[0].trim().toLowerCase();

            // application/octet-stream is a valid fallback some browsers send for binary blobs
            if (!baseMime || baseMime === 'application/octet-stream' || allowedMimes.includes(baseMime)) {
                cb(null, true);
            } else {
                cb(new Error(`File type ${file.mimetype} not allowed. Allowed types: ${allowedMimes.join(', ')}`), false);
            }
        };

        this.upload = multer({
            storage: tempStorage,
            limits: {
                fileSize: config.upload.maxVoiceSize, // 50MB max
                files: 5 // Max 5 files per request
            },
            fileFilter: fileFilter
        });
    }

    /**
     * Process and encrypt uploaded file
     * @param {Object} file - Multer file object
     * @param {Object} metadata - Additional metadata
     * @returns {Object} Encrypted file info
     */
    async processFileUpload(file, metadata = {}) {
        let tempFilePath = null;
        let encryptedFilePath = null;

        try {
            tempFilePath = file.path;

            // Read the temporary file
            const fileBuffer = await fs.readFile(tempFilePath);

            // Generate unique encrypted filename
            const encryptedFilename = this.generateEncryptedFilename(file.originalname);
            encryptedFilePath = path.join(this.encryptedDir, encryptedFilename);

            // Encrypt the file content
            const encryptedData = encrypt(fileBuffer);

            // Save encrypted file
            await fs.writeFile(encryptedFilePath, JSON.stringify({
                encryptedData: encryptedData.encrypted,
                iv: encryptedData.iv,
                authTag: encryptedData.authTag,
                metadata: {
                    originalName: file.originalname,
                    mimeType: file.mimetype,
                    size: file.size,
                    uploadDate: new Date().toISOString(),
                    ...metadata
                }
            }));

            // Delete the temporary file immediately
            await fs.unlink(tempFilePath);
            console.log(`🔒 File encrypted and saved: ${encryptedFilename}`);

            return {
                encryptedFilename,
                encryptedPath: encryptedFilePath,
                originalName: file.originalname,
                mimeType: file.mimetype,
                size: file.size,
                encryptedSize: (await fs.stat(encryptedFilePath)).size,
                metadata
            };

        } catch (error) {
            console.error('❌ Error processing file upload:', error.message);

            // Cleanup on error
            if (tempFilePath) {
                try {
                    await fs.unlink(tempFilePath);
                } catch (unlinkError) {
                    console.error('❌ Error deleting temp file:', unlinkError.message);
                }
            }

            if (encryptedFilePath) {
                try {
                    await fs.unlink(encryptedFilePath);
                } catch (unlinkError) {
                    console.error('❌ Error deleting encrypted file:', unlinkError.message);
                }
            }

            throw error;
        }
    }

    /**
     * Decrypt and retrieve file
     * @param {string} encryptedFilename - Encrypted file name
     * @returns {Object} Decrypted file data
     */
    async retrieveFile(encryptedFilename) {
        try {
            const encryptedFilePath = path.join(this.encryptedDir, encryptedFilename);

            // Read encrypted file
            const fileContent = await fs.readFile(encryptedFilePath, 'utf8');
            const encryptedFileData = JSON.parse(fileContent);

            // Decrypt the file content
            const decryptedBuffer = decrypt({
                encrypted: encryptedFileData.encryptedData,
                iv: encryptedFileData.iv,
                authTag: encryptedFileData.authTag
            });

            return {
                buffer: decryptedBuffer,
                metadata: encryptedFileData.metadata
            };

        } catch (error) {
            console.error('❌ Error retrieving encrypted file:', error.message);
            throw error;
        }
    }

    /**
     * Delete encrypted file
     * @param {string} encryptedFilename - Encrypted file name
     */
    async deleteFile(encryptedFilename) {
        try {
            const encryptedFilePath = path.join(this.encryptedDir, encryptedFilename);
            await fs.unlink(encryptedFilePath);
            console.log(`🗑️ Encrypted file deleted: ${encryptedFilename}`);
        } catch (error) {
            console.error('❌ Error deleting encrypted file:', error.message);
            throw error;
        }
    }

    /**
     * Generate secure filename for encrypted file
     * @param {string} originalName - Original filename
     * @returns {string} Encrypted filename
     */
    generateEncryptedFilename(originalName) {
        const timestamp = Date.now();
        const randomBytes = crypto.randomBytes(16).toString('hex');
        const extension = path.extname(originalName);
        return `encrypted-${timestamp}-${randomBytes}${extension}.enc`;
    }

    /**
     * Get upload middleware
     * @param {string} fieldName - Form field name
     * @param {number} maxCount - Maximum number of files
     * @returns {Function} Multer middleware
     */
    getUploadMiddleware(fieldName = 'biometricFile', maxCount = 1) {
        if (maxCount === 1) {
            return this.upload.single(fieldName);
        } else {
            return this.upload.array(fieldName, maxCount);
        }
    }

    /**
     * Get upload middleware for multiple named fields (e.g. audio + video)
     * @param {Array<{name:string, maxCount:number}>} fields
     * @returns {Function} Multer middleware
     */
    getFieldsMiddleware(fields) {
        return this.upload.fields(fields);
    }

    /**
     * Validate file before processing
     * @param {Object} file - Upload file object
     * @returns {boolean} Validation result
     */
    validateFile(file) {
        // Check file size
        if (file.size > config.upload.maxVoiceSize) {
            throw new Error(`File size ${file.size} exceeds maximum allowed size of ${config.upload.maxVoiceSize}`);
        }

        // Check file extension
        const allowedExtensions = ['.wav', '.mp3', '.mp4', '.m4a', '.webm', '.ogg', '.jpg', '.jpeg', '.png', '.webp', '.json'];
        const fileExtension = path.extname(file.originalname).toLowerCase();

        if (!allowedExtensions.includes(fileExtension)) {
            throw new Error(`File extension ${fileExtension} not allowed`);
        }

        return true;
    }

    /**
     * Clean up old temporary files
     */
    async cleanupTempFiles() {
        try {
            const tempFiles = await fs.readdir(this.tempDir);
            const oneHourAgo = Date.now() - (60 * 60 * 1000); // 1 hour ago

            for (const file of tempFiles) {
                const filePath = path.join(this.tempDir, file);
                const stats = await fs.stat(filePath);

                if (stats.mtimeMs < oneHourAgo) {
                    await fs.unlink(filePath);
                    console.log(`🧹 Cleaned up old temp file: ${file}`);
                }
            }
        } catch (error) {
            console.error('❌ Error cleaning up temp files:', error.message);
        }
    }

    /**
     * Get storage statistics
     * @returns {Object} Storage stats
     */
    async getStorageStats() {
        try {
            const encryptedFiles = await fs.readdir(this.encryptedDir);
            let totalSize = 0;

            for (const file of encryptedFiles) {
                const filePath = path.join(this.encryptedDir, file);
                const stats = await fs.stat(filePath);
                totalSize += stats.size;
            }

            return {
                totalFiles: encryptedFiles.length,
                totalSizeBytes: totalSize,
                totalSizeMB: (totalSize / (1024 * 1024)).toFixed(2)
            };
        } catch (error) {
            console.error('❌ Error getting storage stats:', error.message);
            return {
                totalFiles: 0,
                totalSizeBytes: 0,
                totalSizeMB: '0.00'
            };
        }
    }
}

// Export singleton instance
module.exports = new SecureFileUploadService();