/**
 * Input Validation Middleware
 * Uses express-validator for request validation
 */

const { body, param, query } = require('express-validator');

/**
 * User Registration Validation
 */
const validateRegistration = [
    body('full_name')
        .notEmpty()
        .withMessage('Full name is required')
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters')
        .matches(/^[a-zA-Z\s-']+$/)
        .withMessage('Full name can only contain letters, spaces, hyphens, and apostrophes')
        .trim(),

    body('username')
        .notEmpty()
        .withMessage('Username is required')
        .isLength({ min: 3, max: 100 })
        .withMessage('Username must be between 3 and 100 characters')
        .matches(/^[a-zA-Z0-9_.-]+$/)
        .withMessage('Username can only contain letters, numbers, dots, hyphens, and underscores')
        .trim(),

    body('email')
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail()
        .isLength({ max: 255 })
        .withMessage('Email address is too long'),

    body('password')
        .isLength({ min: 8 })
        .withMessage('Password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

    body('role')
        .optional()
        .isIn(['patient', 'therapist', 'admin'])
        .withMessage('Role must be either patient, therapist, or admin'),

    body('facial_image')
        .optional()
        .custom((value) => {
            if (value && !value.startsWith('data:image/')) {
                throw new Error('Facial image must be a valid base64 image string');
            }
            return true;
        })
];

/**
 * User Login Validation
 */
const validateLogin = [
    body('usernameOrEmail')
        .notEmpty()
        .withMessage('Username or email is required')
        .isLength({ max: 255 })
        .withMessage('Input must not exceed 255 characters')
        .trim(),

    body('password')
        .notEmpty()
        .withMessage('Password is required'),

    body('role')
        .optional()
        .isIn(['patient', 'therapist', 'admin'])
        .withMessage('Role must be either patient, therapist, or admin')
];

/**
 * Biometric Data Validation
 */
const validateBiometricData = [
    body('session_id')
        .isInt({ min: 1 })
        .withMessage('Session ID must be a positive integer'),

    body('data_type')
        .isIn(['audio', 'visual', 'sensor'])
        .withMessage('Data type must be audio, visual, or sensor'),

    body('raw_data')
        .notEmpty()
        .withMessage('Raw data is required'),

    body('metadata')
        .optional()
        .isJSON()
        .withMessage('Metadata must be valid JSON')
];

/**
 * Therapy Session Validation
 */
const validateTherapySession = [
    body('patient_id')
        .isInt({ min: 1 })
        .withMessage('Patient ID must be a positive integer'),

    body('therapist_id')
        .isInt({ min: 1 })
        .withMessage('Therapist ID must be a positive integer'),

    body('session_type')
        .isIn(['assessment', 'practice', 'evaluation'])
        .withMessage('Session type must be assessment, practice, or evaluation'),

    body('duration_minutes')
        .optional()
        .isInt({ min: 1, max: 480 })
        .withMessage('Duration must be between 1 and 480 minutes'),

    body('notes')
        .optional()
        .isLength({ max: 2000 })
        .withMessage('Notes cannot exceed 2000 characters')
        .trim()
];

/**
 * User ID Parameter Validation
 */
const validateUserId = [
    param('userId')
        .isInt({ min: 1 })
        .withMessage('User ID must be a positive integer')
];

/**
 * Session ID Parameter Validation
 */
const validateSessionId = [
    param('sessionId')
        .isInt({ min: 1 })
        .withMessage('Session ID must be a positive integer')
];

/**
 * Pagination Query Validation
 */
const validatePagination = [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer')
        .toInt(),

    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100')
        .toInt(),

    query('sortBy')
        .optional()
        .isIn(['created_at', 'updated_at', 'full_name', 'email'])
        .withMessage('Invalid sort field'),

    query('sortOrder')
        .optional()
        .isIn(['ASC', 'DESC', 'asc', 'desc'])
        .withMessage('Sort order must be ASC or DESC')
        .toUpperCase()
];

/**
 * Password Update Validation
 */
const validatePasswordUpdate = [
    body('currentPassword')
        .notEmpty()
        .withMessage('Current password is required'),

    body('newPassword')
        .isLength({ min: 8 })
        .withMessage('New password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
        .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

    body('confirmPassword')
        .custom((value, { req }) => {
            if (value !== req.body.newPassword) {
                throw new Error('Password confirmation does not match');
            }
            return true;
        })
];

/**
 * Profile Update Validation
 */
const validateProfileUpdate = [
    body('full_name')
        .optional()
        .isLength({ min: 2, max: 100 })
        .withMessage('Full name must be between 2 and 100 characters')
        .matches(/^[a-zA-Z\s-']+$/)
        .withMessage('Full name can only contain letters, spaces, hyphens, and apostrophes')
        .trim(),

    body('email')
        .optional()
        .isEmail()
        .withMessage('Please provide a valid email address')
        .normalizeEmail()
        .isLength({ max: 255 })
        .withMessage('Email address is too long')
];

/**
 * Search Query Validation
 */
const validateSearch = [
    query('q')
        .notEmpty()
        .withMessage('Search query is required')
        .isLength({ min: 1, max: 100 })
        .withMessage('Search query must be between 1 and 100 characters')
        .trim(),

    query('type')
        .optional()
        .isIn(['users', 'sessions', 'all'])
        .withMessage('Search type must be users, sessions, or all')
];

/**
 * Date Range Validation
 */
const validateDateRange = [
    query('startDate')
        .optional()
        .isISO8601()
        .withMessage('Start date must be a valid ISO 8601 date')
        .toDate(),

    query('endDate')
        .optional()
        .isISO8601()
        .withMessage('End date must be a valid ISO 8601 date')
        .toDate()
        .custom((value, { req }) => {
            if (req.query.startDate && value < req.query.startDate) {
                throw new Error('End date cannot be before start date');
            }
            return true;
        })
];

/**
 * Facial Login Validation
 */
const validateFacialLogin = [
    body('facialImage')
        .notEmpty()
        .withMessage('Facial image is required')
        .custom((value) => {
            if (!value.startsWith('data:image/')) {
                throw new Error('Facial image must be a valid base64 image string');
            }
            return true;
        }),

    body('role')
        .notEmpty()
        .withMessage('Role is required')
        .isIn(['patient', 'therapist', 'admin'])
        .withMessage('Role must be either patient, therapist, or admin')
];

/**
 * Custom validation for file uploads
 */
const validateFileUpload = [
    body('file_type')
        .optional()
        .isIn(['audio', 'image', 'document'])
        .withMessage('File type must be audio, image, or document'),

    body('file_size')
        .optional()
        .isInt({ min: 1, max: 50000000 }) // 50MB max
        .withMessage('File size must be between 1 byte and 50MB')
];

module.exports = {
    validateRegistration,
    validateLogin,
    validateFacialLogin,
    validateBiometricData,
    validateTherapySession,
    validateUserId,
    validateSessionId,
    validatePagination,
    validatePasswordUpdate,
    validateProfileUpdate,
    validateSearch,
    validateDateRange,
    validateFileUpload
};