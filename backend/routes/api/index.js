/**
 * Main API Routes Index
 * Mounts different API versions
 */

const express = require('express');
const router = express.Router();

/**
 * API Root Information
 */
router.get('/', (req, res) => {
    res.json({
        message: 'Secure Speech Therapy API',
        versions: {
            v1: {
                status: 'active',
                endpoint: '/api/v1',
                description: 'Current stable API version'
            }
        },
        currentVersion: 'v1',
        defaultVersion: '/api/v1',
        documentation: '/api/v1/docs'
    });
});

/**
 * Mount API Versions
 */
// Mount v1 routes
router.use('/v1', require('./v1'));

/**
 * Future versions can be added here:
 * router.use('/v2', require('./v2'));
 */

/**
 * API Catch-all Route
 */
router.use('*', (req, res) => {
    res.status(404).json({
        error: 'API version not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
        availableVersions: ['v1'],
        suggestion: 'Use /api/v1/ for the current API version'
    });
});

module.exports = router;