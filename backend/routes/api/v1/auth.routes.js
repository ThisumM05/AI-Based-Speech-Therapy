/**
 * Authentication Routes
 * Handles user registration, login, logout, and profile management
 */

const express = require('express');
const router = express.Router();

// Import controllers
const authController = require('../../../controllers/auth.controller');

// Import middleware
const { authenticateToken, requireSelfOrAdmin } = require('../../../middleware/auth');
const {
    validateRegistration,
    validateLogin,
    validateFacialLogin,
    validatePasswordUpdate,
    validateProfileUpdate,
    validateUserId
} = require('../../../middleware/validation');
/**
 * @route   POST /api/v1/auth/register
 * @desc    Register a new user
 * @access  Public
 * @body    { full_name, username, email, password, role? }
 */
router.post('/register', validateRegistration, authController.register);

/**
 * @route   POST /api/v1/auth/login
 * @desc    Login user and return JWT token
 * @access  Public
 * @body    { usernameOrEmail, password, role? }
 */
router.post('/login', validateLogin, authController.login);

/**
 * @route   POST /api/v1/auth/facial-login
 * @desc    Login user using facial recognition
 * @access  Public
 * @body    { facialImage, role }
 */
router.post('/facial-login', validateFacialLogin, authController.facialLogin);

/**
 * @route   GET /api/v1/auth/profile
 * @desc    Get current user profile
 * @access  Private (JWT required)
 */
router.get('/profile', authenticateToken, authController.getProfile);

/**
 * @route   PUT /api/v1/auth/profile
 * @desc    Update current user profile
 * @access  Private (JWT required)
 * @body    { full_name?, email? }
 */
router.put('/profile',
    authenticateToken,
    validateProfileUpdate,
    async (req, res) => {
        try {
            const userId = req.user.id;
            const { full_name, email } = req.body;

            // Import models
            const { models } = require('../../../models');
            const { User } = models;

            // Check if email is already taken by another user
            if (email) {
                const existingUser = await User.findOne({
                    where: {
                        email: email.toLowerCase().trim(),
                        id: { [require('sequelize').Op.ne]: userId } // Not equal to current user
                    }
                });

                if (existingUser) {
                    return res.status(409).json({
                        error: 'Email already taken',
                        message: 'This email address is already in use by another account',
                        timestamp: new Date().toISOString()
                    });
                }
            }

            // Update user
            const updateData = {};
            if (full_name) updateData.full_name = full_name;
            if (email) updateData.email = email.toLowerCase().trim();

            await User.update(updateData, { where: { id: userId } });

            // Get updated user
            const updatedUser = await User.findByPk(userId, {
                attributes: ['id', 'full_name', 'email', 'role', 'created_at', 'updated_at']
            });

            res.json({
                message: 'Profile updated successfully',
                user: updatedUser,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ Profile update error:', error.message);
            res.status(500).json({
                error: 'Profile update failed',
                message: 'Could not update user profile',
                timestamp: new Date().toISOString()
            });
        }
    }
);

/**
 * @route   PUT /api/v1/auth/password
 * @desc    Update user password
 * @access  Private (JWT required)
 * @body    { currentPassword, newPassword, confirmPassword }
 */
router.put('/password',
    authenticateToken,
    validatePasswordUpdate,
    async (req, res) => {
        try {
            const userId = req.user.id;
            const { currentPassword, newPassword } = req.body;

            // Import required modules
            const bcrypt = require('bcrypt');
            const { models } = require('../../../models');
            const { User, AuditLog } = models;

            // Get user with password hash
            const user = await User.findByPk(userId);
            if (!user) {
                return res.status(404).json({
                    error: 'User not found',
                    message: 'User account could not be found',
                    timestamp: new Date().toISOString()
                });
            }

            // Verify current password
            const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
            if (!isCurrentPasswordValid) {
                return res.status(401).json({
                    error: 'Invalid current password',
                    message: 'The current password you entered is incorrect',
                    timestamp: new Date().toISOString()
                });
            }

            // Hash new password
            const saltRounds = 12;
            const newPasswordHash = await bcrypt.hash(newPassword, saltRounds);

            // Update password
            await User.update(
                { password_hash: newPasswordHash },
                { where: { id: userId } }
            );

            // Log password change
            await AuditLog.create({
                user_id: userId,
                action: 'PASSWORD_CHANGED',
                ip_address: req.ip,
                details: {
                    email: user.email,
                    timestamp: new Date().toISOString()
                }
            });

            console.log(`✅ Password changed for user: ${user.email}`);

            res.json({
                message: 'Password updated successfully',
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ Password update error:', error.message);
            res.status(500).json({
                error: 'Password update failed',
                message: 'Could not update password',
                timestamp: new Date().toISOString()
            });
        }
    }
);

/**
 * @route   POST /api/v1/auth/logout
 * @desc    Logout user (client-side token invalidation)
 * @access  Private (JWT required)
 */
router.post('/logout', authenticateToken, authController.logout);

/**
 * @route   GET /api/v1/auth/verify
 * @desc    Verify JWT token validity
 * @access  Private (JWT required)
 */
router.get('/verify', authenticateToken, (req, res) => {
    res.json({
        message: 'Token is valid',
        user: {
            id: req.user.id,
            email: req.user.email,
            role: req.user.role,
            full_name: req.user.full_name
        },
        timestamp: new Date().toISOString()
    });
});

/**
 * @route   GET /api/v1/auth/users/:userId
 * @desc    Get user profile by ID (admin or self only)
 * @access  Private (JWT required, admin or self)
 * @param   userId - User ID to retrieve
 */
router.get('/users/:userId',
    validateUserId,
    authenticateToken,
    requireSelfOrAdmin('userId'),
    async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);

            // Import models
            const { models } = require('../../models');
            const { User } = models;

            const user = await User.findByPk(userId, {
                attributes: ['id', 'full_name', 'email', 'role', 'is_active', 'created_at', 'updated_at']
            });

            if (!user) {
                return res.status(404).json({
                    error: 'User not found',
                    message: 'The requested user could not be found',
                    timestamp: new Date().toISOString()
                });
            }

            res.json({
                message: 'User profile retrieved successfully',
                user,
                timestamp: new Date().toISOString()
            });

        } catch (error) {
            console.error('❌ User retrieval error:', error.message);
            res.status(500).json({
                error: 'User retrieval failed',
                message: 'Could not retrieve user profile',
                timestamp: new Date().toISOString()
            });
        }
    }
);

module.exports = router;