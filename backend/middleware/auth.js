/**
 * JWT Authentication Middleware
 * Verifies JWT tokens and protects routes
 */

const jwt = require('jsonwebtoken');
const config = require('../config');
const { securityLog } = require('./securityLogger');

/**
 * Middleware to verify JWT token
 * Adds user information to req.user if token is valid
 */
const authenticateToken = async (req, res, next) => {
    try {
        // Get token from Authorization header
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                error: 'Access denied',
                message: 'No authentication token provided',
                timestamp: new Date().toISOString()
            });
        }

        // Verify token
        const decoded = jwt.verify(token, config.security.jwtSecret, {
            issuer: 'speech-therapy-api',
            audience: 'speech-therapy-client'
        });

        // Import models dynamically to avoid circular dependency
        const { models } = require('../models');
        const { User } = models;

        // Verify user still exists
        const user = await User.findByPk(decoded.id, {
            attributes: ['id', 'full_name', 'email', 'role', 'created_at']
        });

        if (!user) {
            return res.status(401).json({
                error: 'Invalid token',
                message: 'User associated with token no longer exists',
                timestamp: new Date().toISOString()
            });
        }

        // Add user data to request object
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            full_name: user.full_name,
            created_at: user.created_at
        };

        // Add token payload for reference
        req.tokenPayload = decoded;

        // ── Security log: successful JWT validation ──
        securityLog.jwtValidated(user.id, user.role, req.ip || req.connection?.remoteAddress);

        next();

    } catch (error) {
        // ── Security log: JWT failure ──
        if (error.name === 'TokenExpiredError') {
            securityLog.jwtExpired(req.ip || req.connection?.remoteAddress);
        } else if (error.name === 'JsonWebTokenError') {
            securityLog.jwtFailed(error.message, req.ip || req.connection?.remoteAddress);
        }

        // Handle specific JWT errors
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Token expired',
                message: 'Your authentication token has expired. Please login again.',
                timestamp: new Date().toISOString()
            });
        }

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                error: 'Invalid token',
                message: 'Authentication token is invalid',
                timestamp: new Date().toISOString()
            });
        }

        if (error.name === 'NotBeforeError') {
            return res.status(401).json({
                error: 'Token not active',
                message: 'Authentication token is not yet active',
                timestamp: new Date().toISOString()
            });
        }

        // Generic error
        res.status(500).json({
            error: 'Authentication failed',
            message: 'An error occurred while verifying your token',
            timestamp: new Date().toISOString()
        });
    }
};

/**
 * Middleware to check if user has specific role
 * Use after authenticateToken middleware
 */
const requireRole = (roles) => {
    return (req, res, next) => {
        // Check if user is authenticated
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required',
                message: 'Please authenticate to access this resource',
                timestamp: new Date().toISOString()
            });
        }

        // Convert single role to array
        const requiredRoles = Array.isArray(roles) ? roles : [roles];

        // Check if user has required role
        if (!requiredRoles.includes(req.user.role)) {
            securityLog.rbacDenied(req.user.id, req.user.role, requiredRoles.join('/'), req.originalUrl);
            return res.status(403).json({
                error: 'Access denied',
                message: `This resource requires ${requiredRoles.join(' or ')} role`,
                userRole: req.user.role,
                timestamp: new Date().toISOString()
            });
        }

        next();
    };
};

/**
 * Middleware for therapist-only access
 */
const requireTherapist = requireRole(['therapist', 'admin']);

/**
 * Middleware for admin-only access
 */
const requireAdmin = requireRole('admin');

/**
 * Middleware for patient or therapist access
 */
const requirePatientOrTherapist = requireRole(['patient', 'therapist', 'admin']);

/**
 * RBAC Middleware Functions
 * Specific role-based access control middleware
 */

/**
 * Middleware to check if user is Admin
 * Only allows users with 'admin' role
 */
const isAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'Authentication required',
            message: 'Please authenticate to access this resource',
            timestamp: new Date().toISOString()
        });
    }

    if (req.user.role !== 'admin') {
        securityLog.rbacDenied(req.user.id, req.user.role, 'admin', req.originalUrl);
        return res.status(403).json({
            error: 'Admin access required',
            message: 'This resource is restricted to administrators only',
            currentRole: req.user.role,
            timestamp: new Date().toISOString()
        });
    }

    next();
};

/**
 * Middleware to check if user is Therapist
 * Allows users with 'therapist' or 'admin' role
 */
const isTherapist = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'Authentication required',
            message: 'Please authenticate to access this resource',
            timestamp: new Date().toISOString()
        });
    }

    if (!['therapist', 'admin'].includes(req.user.role)) {
        securityLog.rbacDenied(req.user.id, req.user.role, 'therapist/admin', req.originalUrl);
        return res.status(403).json({
            error: 'Therapist access required',
            message: 'This resource is restricted to therapists and administrators',
            currentRole: req.user.role,
            timestamp: new Date().toISOString()
        });
    }

    next();
};

/**
 * Middleware to check if user is Patient
 * Allows users with 'patient', 'therapist', or 'admin' role
 * (Therapists and admins can access patient resources for management)
 */
const isPatient = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'Authentication required',
            message: 'Please authenticate to access this resource',
            timestamp: new Date().toISOString()
        });
    }

    if (!['patient', 'therapist', 'admin'].includes(req.user.role)) {
        return res.status(403).json({
            error: 'Patient access required',
            message: 'This resource is restricted to patients, therapists, and administrators',
            currentRole: req.user.role,
            timestamp: new Date().toISOString()
        });
    }

    next();
};

/**
 * Middleware for strict patient-only access
 * Only allows users with 'patient' role (no therapist/admin override)
 */
const isPatientOnly = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            error: 'Authentication required',
            message: 'Please authenticate to access this resource',
            timestamp: new Date().toISOString()
        });
    }

    if (req.user.role !== 'patient') {
        return res.status(403).json({
            error: 'Patient-only access required',
            message: 'This resource is restricted to patients only',
            currentRole: req.user.role,
            timestamp: new Date().toISOString()
        });
    }

    next();
};

/**
 * Middleware to check if user can access patient data
 * Allows: patient accessing their own data, therapist assigned to patient, admin
 */
const canAccessPatientData = (patientIdParam = 'patientId') => {
    return async (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required',
                message: 'Please authenticate to access this resource',
                timestamp: new Date().toISOString()
            });
        }

        const requestedPatientId = parseInt(req.params[patientIdParam]);
        const currentUserId = req.user.id;
        const userRole = req.user.role;

        // Admin can access all patient data
        if (userRole === 'admin') {
            return next();
        }

        // Patient can only access their own data
        if (userRole === 'patient' && currentUserId === requestedPatientId) {
            return next();
        }

        // Therapist can access assigned patients (implement assignment logic here)
        if (userRole === 'therapist') {
            // TODO: Check if therapist is assigned to this patient
            // For now, allow all therapists to access patient data
            // In production, you would check the TherapySession or assignment table
            return next();
        }

        res.status(403).json({
            error: 'Access denied',
            message: 'You do not have permission to access this patient data',
            timestamp: new Date().toISOString()
        });
    };
};

/**
 * Optional authentication middleware
 * Adds user info if token exists but doesn't fail if missing
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.split(' ')[1];

        if (!token) {
            // No token provided, continue without authentication
            return next();
        }

        // Verify token if provided
        const decoded = jwt.verify(token, config.security.jwtSecret, {
            issuer: 'speech-therapy-api',
            audience: 'speech-therapy-client'
        });

        const { models } = require('../models');
        const { User } = models;

        const user = await User.findByPk(decoded.id, {
            attributes: ['id', 'full_name', 'email', 'role']
        });

        if (user) {
            req.user = {
                id: user.id,
                email: user.email,
                role: user.role,
                full_name: user.full_name
            };
            req.tokenPayload = decoded;
        }

        next();

    } catch (error) {
        // If token verification fails, continue without authentication
        console.warn('⚠️ Optional auth failed:', error.message);
        next();
    }
};

/**
 * Middleware to validate self-access or admin access
 * User can only access their own data unless they are admin
 */
const requireSelfOrAdmin = (userIdParam = 'userId') => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required',
                message: 'Please authenticate to access this resource',
                timestamp: new Date().toISOString()
            });
        }

        const requestedUserId = parseInt(req.params[userIdParam]);
        const currentUserId = req.user.id;
        const isAdmin = req.user.role === 'admin';

        // Allow access if user is admin or accessing their own data
        if (isAdmin || currentUserId === requestedUserId) {
            return next();
        }

        res.status(403).json({
            error: 'Access denied',
            message: 'You can only access your own data',
            timestamp: new Date().toISOString()
        });
    };
};

module.exports = {
    authenticateToken,
    requireRole,
    requireTherapist,
    requireAdmin,
    requirePatientOrTherapist,
    optionalAuth,
    requireSelfOrAdmin,
    // RBAC Middleware
    isAdmin,
    isTherapist,
    isPatient,
    isPatientOnly,
    canAccessPatientData
};