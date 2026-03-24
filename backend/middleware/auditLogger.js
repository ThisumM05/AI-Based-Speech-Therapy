/**
 * Enhanced Audit Logging Middleware
 * Comprehensive security event logging for cybersecurity compliance
 */

/**
 * Middleware to log authentication attempts
 * @param {string} action - Type of auth action (LOGIN_SUCCESS, LOGIN_FAILED, etc.)
 * @param {Object} req - Express request object
 * @param {Object} additionalData - Extra data to log
 */
const logAuthEvent = async (action, req, additionalData = {}) => {
    try {
        // Dynamic import to avoid circular dependency
        const { models } = require('../models');
        const { AuditLog } = models;

        const auditData = {
            user_id: additionalData.userId || null,
            action: action,
            ip_address: req.ip || req.connection.remoteAddress || 'Unknown',
            user_agent: req.get('User-Agent') || 'Unknown',
            details: {
                timestamp: new Date().toISOString(),
                endpoint: req.originalUrl,
                method: req.method,
                email: additionalData.email || null,
                success: additionalData.success !== false,
                ...additionalData
            }
        };

        await AuditLog.create(auditData);

        // Console logging for monitoring
        const emoji = auditData.details.success ? '✅' : '❌';
        console.log(`${emoji} [AUDIT] ${action}: User ${auditData.details.email || 'Anonymous'} from ${auditData.ip_address}`);

        return auditData;
    } catch (error) {
        console.error('❌ Failed to create audit log:', error.message);
    }
};

/**
 * Middleware to log admin access attempts
 * @param {string} action - Admin action being performed
 * @param {Object} req - Express request object
 * @param {Object} additionalData - Extra data to log
 */
const logAdminAccess = async (action, req, additionalData = {}) => {
    try {
        // Dynamic import to avoid circular dependency
        const { models } = require('../models');
        const { AuditLog } = models;

        const auditData = {
            user_id: req.user ? req.user.id : null,
            action: `ADMIN_${action}`,
            ip_address: req.ip || req.connection.remoteAddress || 'Unknown',
            user_agent: req.get('User-Agent') || 'Unknown',
            details: {
                timestamp: new Date().toISOString(),
                endpoint: req.originalUrl,
                method: req.method,
                adminEmail: req.user ? req.user.email : null,
                adminRole: req.user ? req.user.role : null,
                ...additionalData
            }
        };

        await AuditLog.create(auditData);

        console.log(`🛡️ [ADMIN AUDIT] ${action}: ${auditData.details.adminEmail} from ${auditData.ip_address}`);

        return auditData;
    } catch (error) {
        console.error('❌ Failed to log admin access:', error.message);
    }
};

/**
 * Middleware to log AI processing access
 * @param {string} processingType - Type of AI processing
 * @param {Object} req - Express request object
 * @param {Object} additionalData - Extra data to log
 */
const logAIProcessingAccess = async (processingType, req, additionalData = {}) => {
    try {
        // Dynamic import to avoid circular dependency
        const { models } = require('../models');
        const { AuditLog } = models;

        const auditData = {
            user_id: req.user ? req.user.id : null,
            action: `AI_PROCESSING_${processingType}`,
            ip_address: req.ip || req.connection.remoteAddress || 'Unknown',
            user_agent: req.get('User-Agent') || 'Unknown',
            details: {
                timestamp: new Date().toISOString(),
                endpoint: req.originalUrl,
                method: req.method,
                userEmail: req.user ? req.user.email : null,
                userRole: req.user ? req.user.role : null,
                processingType,
                ...additionalData
            }
        };

        await AuditLog.create(auditData);

        console.log(`🤖 [AI AUDIT] ${processingType}: ${auditData.details.userEmail} from ${auditData.ip_address}`);

        return auditData;
    } catch (error) {
        console.error('❌ Failed to log AI processing access:', error.message);
    }
};

/**
 * Middleware to log file operations
 * @param {string} operation - File operation type (UPLOAD, DOWNLOAD, DELETE)
 * @param {Object} req - Express request object
 * @param {Object} additionalData - Extra data to log
 */
const logFileOperation = async (operation, req, additionalData = {}) => {
    try {
        // Dynamic import to avoid circular dependency
        const { models } = require('../models');
        const { AuditLog } = models;

        const auditData = {
            user_id: req.user ? req.user.id : null,
            action: `FILE_${operation}`,
            ip_address: req.ip || req.connection.remoteAddress || 'Unknown',
            user_agent: req.get('User-Agent') || 'Unknown',
            details: {
                timestamp: new Date().toISOString(),
                endpoint: req.originalUrl,
                method: req.method,
                userEmail: req.user ? req.user.email : null,
                userRole: req.user ? req.user.role : null,
                operation,
                ...additionalData
            }
        };

        await AuditLog.create(auditData);

        const emoji = operation === 'UPLOAD' ? '📤' : operation === 'DOWNLOAD' ? '📥' : '🗑️';
        console.log(`${emoji} [FILE AUDIT] ${operation}: ${auditData.details.userEmail} - ${additionalData.filename || 'Unknown file'}`);

        return auditData;
    } catch (error) {
        console.error('❌ Failed to log file operation:', error.message);
    }
};

/**
 * Middleware to log security events
 * @param {string} event - Security event type
 * @param {Object} req - Express request object (can be null for system events)
 * @param {Object} additionalData - Extra data to log
 */
const logSecurityEvent = async (event, req, additionalData = {}) => {
    try {
        // Dynamic import to avoid circular dependency
        const { models } = require('../models');
        const { AuditLog } = models;

        const auditData = {
            user_id: additionalData.userId || (req && req.user ? req.user.id : null),
            action: `SECURITY_${event}`,
            ip_address: req ? (req.ip || req.connection.remoteAddress || 'Unknown') : 'System',
            user_agent: req ? (req.get('User-Agent') || 'Unknown') : 'System',
            details: {
                timestamp: new Date().toISOString(),
                endpoint: req ? req.originalUrl : null,
                method: req ? req.method : null,
                event,
                severity: additionalData.severity || 'MEDIUM',
                ...additionalData
            }
        };

        await AuditLog.create(auditData);

        const severityEmoji = {
            'LOW': '🔵',
            'MEDIUM': '🟡',
            'HIGH': '🟠',
            'CRITICAL': '🔴'
        };

        console.log(`${severityEmoji[auditData.details.severity] || '⚪'} [SECURITY AUDIT] ${event}: ${JSON.stringify(additionalData)}`);

        return auditData;
    } catch (error) {
        console.error('❌ Failed to log security event:', error.message);
    }
};

/**
 * Express middleware to automatically log all incoming requests
 */
const auditRequestMiddleware = (req, res, next) => {
    // Skip logging for static files and health checks
    const skipPaths = ['/health', '/favicon.ico', '/robots.txt'];
    const isStaticFile = req.url.includes('.css') || req.url.includes('.js') || req.url.includes('.png') || req.url.includes('.jpg');

    if (!skipPaths.includes(req.path) && !isStaticFile) {
        // Log API requests (non-blocking)
        setImmediate(async () => {
            try {
                // Dynamic import to avoid circular dependency
                const { models } = require('../models');
                const { AuditLog } = models;

                await AuditLog.create({
                    user_id: req.user ? req.user.id : null,
                    action: 'API_REQUEST',
                    ip_address: req.ip || req.connection.remoteAddress || 'Unknown',
                    user_agent: req.get('User-Agent') || 'Unknown',
                    details: {
                        timestamp: new Date().toISOString(),
                        endpoint: req.originalUrl,
                        method: req.method,
                        userEmail: req.user ? req.user.email : null,
                        userRole: req.user ? req.user.role : null,
                        query: Object.keys(req.query).length > 0 ? req.query : null,
                        params: Object.keys(req.params).length > 0 ? req.params : null
                    }
                });
            } catch (error) {
                console.error('❌ Failed to log API request:', error.message);
            }
        });
    }

    next();
};

/**
 * Middleware to detect suspicious activities
 */
const suspiciousActivityDetection = (req, res, next) => {
    // Detect potential security threats
    const suspiciousPatterns = [
        /script/i,
        /javascript/i,
        /onload/i,
        /onclick/i,
        /eval\(/i,
        /document\.cookie/i,
        /localStorage/i,
        /sessionStorage/i,
        /<script/i,
        /\.\.\/\.\./,  // Path traversal
        /\/etc\/passwd/,
        /\/proc\/self/,
        /union.*select/i,  // SQL injection
        /insert.*into/i,
        /drop.*table/i,
        /delete.*from/i
    ];

    let suspiciousContent = null;
    const checkContent = (content) => {
        if (typeof content === 'string') {
            for (let pattern of suspiciousPatterns) {
                if (pattern.test(content)) {
                    return pattern.toString();
                }
            }
        } else if (typeof content === 'object') {
            for (let key in content) {
                const result = checkContent(content[key]);
                if (result) return result;
            }
        }
        return null;
    };

    // Check URL, query parameters, and body for suspicious content
    suspiciousContent = checkContent(req.originalUrl) ||
        checkContent(req.query) ||
        checkContent(req.body);

    if (suspiciousContent) {
        // Log suspicious activity (non-blocking)
        setImmediate(() => {
            logSecurityEvent('SUSPICIOUS_ACTIVITY_DETECTED', req, {
                severity: 'HIGH',
                pattern: suspiciousContent,
                url: req.originalUrl,
                body: req.body,
                query: req.query,
                userAgent: req.get('User-Agent')
            });
        });
    }

    next();
};

/**
 * Get comprehensive audit logs with filtering
 * @param {Object} filters - Filtering options
 * @param {number} limit - Number of records to return
 * @param {number} offset - Offset for pagination
 */
const getAuditLogs = async (filters = {}, limit = 100, offset = 0) => {
    try {
        // Dynamic imports to avoid circular dependencies
        const { Op } = require('sequelize');
        const { models } = require('../models');
        const { AuditLog, User } = models;

        const whereClause = {};

        // Apply filters
        if (filters.action) {
            whereClause.action = filters.action;
        }

        if (filters.userId) {
            whereClause.user_id = filters.userId;
        }

        if (filters.ipAddress) {
            whereClause.ip_address = filters.ipAddress;
        }

        if (filters.startDate && filters.endDate) {
            whereClause.created_at = {
                [Op.between]: [filters.startDate, filters.endDate]
            };
        }

        if (filters.actions && Array.isArray(filters.actions)) {
            whereClause.action = {
                [Op.in]: filters.actions
            };
        }

        const logs = await AuditLog.findAndCountAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'email', 'role', 'first_name', 'last_name'],
                    required: false
                }
            ],
            order: [['created_at', 'DESC']],
            limit: Math.min(limit, 1000), // Cap at 1000 for performance
            offset: offset
        });

        return {
            logs: logs.rows,
            total: logs.count,
            limit,
            offset
        };

    } catch (error) {
        console.error('❌ Failed to retrieve audit logs:', error.message);
        throw error;
    }
};

/**
 * Generate security report
 * @param {Date} startDate - Start date for report
 * @param {Date} endDate - End date for report
 */
const generateSecurityReport = async (startDate, endDate) => {
    try {
        // Dynamic imports to avoid circular dependencies
        const { Op, fn, col } = require('sequelize').Sequelize;
        const { models } = require('../models');
        const { AuditLog } = models;

        // Get statistics for the date range
        const stats = await AuditLog.findAll({
            where: {
                created_at: {
                    [Op.between]: [startDate, endDate]
                }
            },
            attributes: [
                'action',
                [fn('COUNT', col('id')), 'count']
            ],
            group: ['action'],
            order: [[fn('COUNT', col('id')), 'DESC']]
        });

        // Security-specific statistics
        const securityEvents = await AuditLog.findAll({
            where: {
                created_at: {
                    [Op.between]: [startDate, endDate]
                },
                action: {
                    [Op.like]: 'SECURITY_%'
                }
            },
            order: [['created_at', 'DESC']]
        });

        // Failed login attempts
        const failedLogins = await AuditLog.findAll({
            where: {
                created_at: {
                    [Op.between]: [startDate, endDate]
                },
                action: 'LOGIN_FAILED'
            },
            order: [['created_at', 'DESC']]
        });

        return {
            period: { startDate, endDate },
            actionStatistics: stats,
            securityEvents: securityEvents,
            failedLoginAttempts: failedLogins,
            summary: {
                totalEvents: stats.reduce((sum, stat) => sum + parseInt(stat.dataValues.count), 0),
                securityEventsCount: securityEvents.length,
                failedLoginsCount: failedLogins.length
            }
        };

    } catch (error) {
        console.error('❌ Failed to generate security report:', error.message);
        throw error;
    }
};

module.exports = {
    logAuthEvent,
    logAdminAccess,
    logAIProcessingAccess,
    logFileOperation,
    logSecurityEvent,
    auditRequestMiddleware,
    suspiciousActivityDetection,
    getAuditLogs,
    generateSecurityReport
};