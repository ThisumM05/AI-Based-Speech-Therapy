/**
 * Simple HTTP Server for Media Test
 * Serves the camera and microphone test HTML file
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8081;
const HTML_FILE = path.join(__dirname, 'camera-microphone-test.html');

const server = http.createServer((req, res) => {
    // Set CORS headers for local development
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.url === '/' || req.url === '/test') {
        // Serve the HTML file
        fs.readFile(HTML_FILE, 'utf8', (err, data) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('Error loading test file: ' + err.message);
                return;
            }

            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });
    } else if (req.url === '/health') {
        // Health check endpoint
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'ok',
            service: 'Media Test Server',
            timestamp: new Date().toISOString()
        }));
    } else {
        // 404 for other routes
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end(`
            <html>
                <body style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
                    <h1>404 - Not Found</h1>
                    <p>Go to <a href="/">Media Test</a></p>
                </body>
            </html>
        `);
    }
});

server.listen(PORT, () => {
    console.log(`📹 Media Test Server Started Successfully!`);
    console.log(`🌐 Open in browser: http://localhost:${PORT}`);
    console.log(`📄 Test file: ${HTML_FILE}`);
    console.log(`⚡ Server ready for camera and microphone testing`);
    console.log(`\n🔑 Features:`);
    console.log(`   • Camera and microphone permission requests`);
    console.log(`   • Live video feed display`);
    console.log(`   • Real-time audio visualization`);
    console.log(`   • Device enumeration`);
    console.log(`   • Permission status monitoring`);
    console.log(`\n🛑 Press Ctrl+C to stop server`);
});

// Handle server errors
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Try a different port.`);
    } else {
        console.error('❌ Server error:', err.message);
    }
    process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down media test server...');
    server.close(() => {
        console.log('✅ Server stopped gracefully');
        process.exit(0);
    });
});

module.exports = server;