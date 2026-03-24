/**
 * Authentication Controller
 * Handles user registration, login, and authentication with comprehensive audit logging
 */

const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const config = require('../config');
const { logAuthEvent, logSecurityEvent } = require('../middleware/auditLogger');
const { getSettings } = require('../config/lockoutConfig');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

/**
 * Register new user
 * POST /api/v1/auth/register
 */
const register = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: 'Validation failed',
                details: errors.array(),
                timestamp: new Date().toISOString()
            });
        }

        const { full_name, username, email, password, role, facial_image } = req.body;

        // Import models dynamically to avoid circular dependency
        const { models } = require('../models');
        const { User } = models;

        // Check if username already exists
        const existingUsername = await User.findOne({ where: { username } });
        if (existingUsername) {
            return res.status(409).json({
                error: 'Username already exists',
                message: 'This username is already taken',
                timestamp: new Date().toISOString()
            });
        }

        // Check if email already exists
        const existingEmail = await User.findOne({ where: { email } });
        if (existingEmail) {
            return res.status(409).json({
                error: 'Email already exists',
                message: 'An account with this email address already exists',
                timestamp: new Date().toISOString()
            });
        }

        // Hash password with bcrypt
        const saltRounds = 12; // High security salt rounds
        const password_hash = await bcrypt.hash(password, saltRounds);

        // Prepare user data
        const userData = {
            full_name,
            username,
            email: email.toLowerCase().trim(), // Normalize email
            password_hash,
            role: role || 'patient' // Default to patient role
        };

        // Add facial image if provided (optional)
        if (facial_image) {
            // Store as buffer from base64
            const base64Data = facial_image.replace(/^data:image\/\w+;base64,/, '');
            userData.facial_image = Buffer.from(base64Data, 'base64');
        }

        // Create new user
        const newUser = await User.create(userData);

        // Log registration for audit
        console.log(`✅ New user registered: ${username} (${email}) (${role || 'patient'})`);

        // Return success without sensitive data
        res.status(201).json({
            message: 'User registered successfully',
            user: {
                id: newUser.id,
                full_name: newUser.full_name,
                username: newUser.username,
                email: newUser.email,
                role: newUser.role,
                created_at: newUser.created_at
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Registration error:', error.message);

        // Handle specific Sequelize errors
        if (error.name === 'SequelizeUniqueConstraintError') {
            const field = error.fields?.username ? 'Username' : 'Email';
            return res.status(409).json({
                error: `${field} already registered`,
                message: `This ${field.toLowerCase()} is already in use`,
                timestamp: new Date().toISOString()
            });
        }

        if (error.name === 'SequelizeValidationError') {
            return res.status(400).json({
                error: 'Validation error',
                message: error.message,
                timestamp: new Date().toISOString()
            });
        }

        res.status(500).json({
            error: 'Registration failed',
            message: 'An internal error occurred during registration',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Login user
 * POST /api/v1/auth/login
 */
const login = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: 'Validation failed',
                details: errors.array(),
                timestamp: new Date().toISOString()
            });
        }

        const { usernameOrEmail, password } = req.body;

        // Import models dynamically
        const { models } = require('../models');
        const { User, AuditLog } = models;
        const { Op } = require('sequelize');

        // Find user by username OR email
        const user = await User.findOne({
            where: {
                [Op.or]: [
                    { username: usernameOrEmail.trim() },
                    { email: usernameOrEmail.toLowerCase().trim() }
                ]
            }
        });

        if (!user) {
            await logAuthEvent('LOGIN_FAILED', req, {
                reason: 'user_not_found',
                usernameOrEmail: usernameOrEmail,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(401).json({
                error: 'Invalid credentials',
                message: 'Username/email or password is incorrect',
                timestamp: new Date().toISOString()
            });
        }

        // Check if account is deactivated by admin
        if (user.is_active === false) {
            await logAuthEvent('LOGIN_FAILED', req, {
                userId: user.id,
                reason: 'account_deactivated',
                email: user.email,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(403).json({
                error: 'Account deactivated',
                message: 'Your account has been deactivated. Please contact an administrator.',
                timestamp: new Date().toISOString()
            });
        }

        // Check if account is currently locked due to failed attempts
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            const remainingMs = new Date(user.locked_until) - new Date();
            const remainingMinutes = Math.ceil(remainingMs / 60000);
            await logAuthEvent('LOGIN_FAILED', req, {
                userId: user.id,
                reason: 'account_locked',
                email: user.email,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(423).json({
                error: 'Account locked',
                message: `Your account is temporarily locked due to multiple failed login attempts. Try again in ${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}, or contact an administrator to unlock it.`,
                lockedUntil: user.locked_until,
                remainingMinutes,
                timestamp: new Date().toISOString()
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
            const { maxFailedAttempts, lockoutDurationMinutes } = getSettings();
            const newAttempts = (user.failed_login_attempts || 0) + 1;
            const shouldLock = newAttempts >= maxFailedAttempts;
            const lockedUntil = shouldLock
                ? (lockoutDurationMinutes > 0
                    ? new Date(Date.now() + lockoutDurationMinutes * 60 * 1000)
                    : new Date('9999-12-31')) // permanent lock until admin unlocks
                : null;

            // When the limit is hit: lock AND permanently deactivate the account.
            // is_active = false means the account requires an admin to re-enable it.
            await User.update(
                {
                    failed_login_attempts: newAttempts,
                    locked_until: shouldLock ? lockedUntil : user.locked_until,
                    is_active: shouldLock ? false : user.is_active,
                },
                { where: { id: user.id } }
            );

            await logAuthEvent('LOGIN_FAILED', req, {
                userId: user.id,
                reason: 'invalid_password',
                email: user.email,
                failedAttempts: newAttempts,
                accountLocked: shouldLock,
                accountDeactivated: shouldLock,
                success: false,
                severity: shouldLock ? 'HIGH' : 'MEDIUM'
            });

            if (shouldLock) {
                console.warn(`🔒 Account deactivated: ${user.email} (${user.username}) after ${newAttempts} failed login attempts`);
                return res.status(423).json({
                    error: 'Account locked',
                    message: `Too many failed login attempts. Your account has been deactivated. Please contact an administrator to restore access.`,
                    accountDeactivated: true,
                    failedAttempts: newAttempts,
                    timestamp: new Date().toISOString()
                });
            }

            const attemptsLeft = maxFailedAttempts - newAttempts;
            return res.status(401).json({
                error: 'Invalid credentials',
                message: `Incorrect password. ${attemptsLeft} attempt${attemptsLeft !== 1 ? 's' : ''} remaining before your account is deactivated.`,
                attemptsRemaining: attemptsLeft,
                timestamp: new Date().toISOString()
            });
        }

        // Role validation — block if selected role doesn't match account role
        const { role: selectedRole } = req.body;
        if (selectedRole && selectedRole !== user.role) {
            await logAuthEvent('LOGIN_FAILED', req, {
                userId: user.id,
                reason: 'role_mismatch',
                email: user.email,
                selectedRole,
                actualRole: user.role,
                success: false,
                severity: 'HIGH'
            });
            console.warn(`⚠️  Role mismatch: ${user.email} (${user.username}) tried to sign in as "${selectedRole}" but account role is "${user.role}"`);
            return res.status(403).json({
                error: 'Role mismatch',
                message: `Incorrect role selected. Your account is registered as "${user.role}".`,
                timestamp: new Date().toISOString()
            });
        }

        // Generate JWT token
        const tokenPayload = {
            id: user.id,
            email: user.email,
            role: user.role,
            iat: Math.floor(Date.now() / 1000)
        };

        const accessToken = jwt.sign(
            tokenPayload,
            config.security.jwtSecret,
            {
                expiresIn: '24h',
                issuer: 'speech-therapy-api',
                audience: 'speech-therapy-client'
            }
        );

        // Reset failed login counter on successful login
        if (user.failed_login_attempts > 0 || user.locked_until) {
            await User.update(
                { failed_login_attempts: 0, locked_until: null },
                { where: { id: user.id } }
            );
        }

        // Log successful login with enhanced audit logging
        await logAuthEvent('LOGIN_SUCCESS', req, {
            userId: user.id,
            email: user.email,
            role: user.role,
            success: true,
            tokenGenerated: true
        });

        console.log(`✅ User logged in: ${user.email} (${user.role})`);

        // Return success with token
        res.json({
            message: 'Login successful',
            accessToken,
            tokenType: 'Bearer',
            expiresIn: '24h',
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Login error:', error.message);

        res.status(500).json({
            error: 'Login failed',
            message: 'An internal error occurred during login',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Facial recognition login
 * POST /api/v1/auth/facial-login
 */
const facialLogin = async (req, res) => {
    try {
        // Check validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                error: 'Validation failed',
                details: errors.array(),
                timestamp: new Date().toISOString()
            });
        }

        const { facialImage, role } = req.body;

        // Import models dynamically
        const { models } = require('../models');
        const { User } = models;

        // Convert base64 image to buffer for comparison
        const uploadedImageBase64 = facialImage.replace(/^data:image\/\w+;base64,/, '');
        const uploadedImageBuffer = Buffer.from(uploadedImageBase64, 'base64');

        // Find users with facial images and matching role
        const usersWithFacialData = await User.findAll({
            where: {
                facial_image: { [require('sequelize').Op.ne]: null },
                role: role
            }
        });

        if (usersWithFacialData.length === 0) {
            await logAuthEvent('FACIAL_LOGIN_FAILED', req, {
                reason: 'no_users_with_facial_data',
                role: role,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(401).json({
                error: 'Facial recognition failed',
                message: 'No matching face found. Please use password login or enroll your face first.',
                timestamp: new Date().toISOString()
            });
        }

        // OpenCV-based facial recognition using python script
        let matchedUser = null;
        let matchDetails = {};

        // Create temp directory if it doesn't exist
        const tempDir = path.join(__dirname, '../temp');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        const timestamp = Date.now();
        const uploadedImagePath = path.join(tempDir, `login_upload_${timestamp}.jpg`);

        try {
            // Save uploaded image to temp file
            fs.writeFileSync(uploadedImagePath, uploadedImageBuffer);

            // Compare against each candidate
            for (const user of usersWithFacialData) {
                if (!user.facial_image) continue;

                const userImagePath = path.join(tempDir, `user_${user.id}_${timestamp}.jpg`);
                fs.writeFileSync(userImagePath, user.facial_image);

                // Run python comparison script
                const compareFace = () => new Promise((resolve) => {
                    const pythonProcess = spawn('python', [
                        path.join(__dirname, '../python/compare_faces.py'),
                        uploadedImagePath,
                        userImagePath
                    ]);

                    let dataString = '';
                    pythonProcess.stdout.on('data', (data) => {
                        dataString += data.toString();
                    });

                    pythonProcess.stderr.on('data', (data) => {
                        // console.error('Python stderr:', data.toString());
                    });

                    pythonProcess.on('close', (code) => {
                        if (code !== 0) resolve({ match: false, error: 'Process failed' });
                        try {
                            resolve(JSON.parse(dataString));
                        } catch (e) {
                            resolve({ match: false, error: 'JSON parse error' });
                        }
                    });
                });

                const result = await compareFace();

                // Cleanup user temp file immediately
                try { fs.unlinkSync(userImagePath); } catch (e) { }

                // Check for OpenCV installation issues
                if (result.installation_required) {
                    await logAuthEvent('FACIAL_LOGIN_FAILED', req, {
                        reason: 'opencv_not_installed',
                        role: role,
                        success: false,
                        severity: 'HIGH'
                    });
                    return res.status(500).json({
                        error: 'Facial recognition setup required',
                        message: 'OpenCV is not installed on the server. Please contact an administrator.',
                        technical_details: result.error,
                        timestamp: new Date().toISOString()
                    });
                }

                if (result.match) {
                    matchedUser = user;
                    matchDetails = result;
                    break;
                }
            }
        } catch (err) {
            console.error('Facial recognition error:', err);
        } finally {
            // Cleanup uploaded temp file
            try {
                if (fs.existsSync(uploadedImagePath)) fs.unlinkSync(uploadedImagePath);
            } catch (e) { }
        }

        if (!matchedUser) {
            await logAuthEvent('FACIAL_LOGIN_FAILED', req, {
                reason: 'no_face_match',
                role: role,
                candidatesChecked: usersWithFacialData.length,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(401).json({
                error: 'Facial recognition failed',
                message: 'Face not recognized. Please try again or use password login.',
                timestamp: new Date().toISOString()
            });
        }

        // Check if account is deactivated (if column exists)
        if (matchedUser.is_active === false) {
            await logAuthEvent('FACIAL_LOGIN_FAILED', req, {
                userId: matchedUser.id,
                reason: 'account_deactivated',
                email: matchedUser.email,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(403).json({
                error: 'Account deactivated',
                message: 'Your account has been deactivated. Please contact an administrator.',
                timestamp: new Date().toISOString()
            });
        }

        // Check if account is locked
        if (matchedUser.locked_until && new Date(matchedUser.locked_until) > new Date()) {
            const remainingMs = new Date(matchedUser.locked_until) - new Date();
            const remainingMinutes = Math.ceil(remainingMs / 60000);
            await logAuthEvent('FACIAL_LOGIN_FAILED', req, {
                userId: matchedUser.id,
                reason: 'account_locked',
                email: matchedUser.email,
                success: false,
                severity: 'MEDIUM'
            });
            return res.status(423).json({
                error: 'Account locked',
                message: `Your account is temporarily locked. Try again in ${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}.`,
                timestamp: new Date().toISOString()
            });
        }

        // Generate JWT token
        const tokenPayload = {
            id: matchedUser.id,
            email: matchedUser.email,
            role: matchedUser.role,
            iat: Math.floor(Date.now() / 1000)
        };

        const accessToken = jwt.sign(
            tokenPayload,
            config.security.jwtSecret,
            {
                expiresIn: '24h',
                issuer: 'speech-therapy-api',
                audience: 'speech-therapy-client'
            }
        );

        // Reset failed login counter on successful login
        if (matchedUser.failed_login_attempts > 0 || matchedUser.locked_until) {
            await User.update(
                { failed_login_attempts: 0, locked_until: null },
                { where: { id: matchedUser.id } }
            );
        }

        // Log successful facial login
        await logAuthEvent('FACIAL_LOGIN_SUCCESS', req, {
            userId: matchedUser.id,
            email: matchedUser.email,
            role: matchedUser.role,
            success: true,
            authMethod: 'facial_recognition'
        });

        console.log(`✅ User logged in via facial recognition: ${matchedUser.email} (${matchedUser.role})`);

        // Return success with token
        res.json({
            message: 'Facial login successful',
            accessToken,
            tokenType: 'Bearer',
            expiresIn: '24h',
            user: {
                id: matchedUser.id,
                full_name: matchedUser.full_name,
                email: matchedUser.email,
                role: matchedUser.role
            },
            facialRecognition: {
                score: matchDetails.score,
                threshold: matchDetails.threshold,
                mse: matchDetails.mse
            },
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Facial login error:', error.message);

        res.status(500).json({
            error: 'Facial login failed',
            message: 'An internal error occurred during facial recognition',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Get current user profile
 * GET /api/v1/auth/profile
 */
const getProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        // Import models dynamically
        const { models } = require('../models');
        const { User } = models;

        const user = await User.findByPk(userId, {
            attributes: ['id', 'full_name', 'email', 'role', 'created_at', 'updated_at']
        });

        if (!user) {
            return res.status(404).json({
                error: 'User not found',
                message: 'User profile could not be found',
                timestamp: new Date().toISOString()
            });
        }

        res.json({
            message: 'Profile retrieved successfully',
            user,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Profile retrieval error:', error.message);

        res.status(500).json({
            error: 'Profile retrieval failed',
            message: 'Could not retrieve user profile',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Logout user (invalidate token client-side)
 * POST /api/v1/auth/logout
 */
const logout = async (req, res) => {
    try {
        // Import models dynamically
        const { models } = require('../models');
        const { AuditLog } = models;

        // Log logout
        await AuditLog.create({
            user_id: req.user.id,
            action: 'LOGOUT',
            ip_address: req.ip,
            details: {
                email: req.user.email,
                timestamp: new Date().toISOString()
            }
        });

        console.log(`✅ User logged out: ${req.user.email}`);

        res.json({
            message: 'Logout successful',
            note: 'Please discard your access token on the client side',
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('❌ Logout error:', error.message);

        res.status(500).json({
            error: 'Logout failed',
            message: 'An error occurred during logout',
            timestamp: new Date().toISOString()
        });
    }
};

module.exports = {
    register,
    login,
    facialLogin,
    getProfile,
    logout
};