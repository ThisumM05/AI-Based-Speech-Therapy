# 🛡️ Security Architecture Documentation

## Secure AI-Based Speech Therapy Web Application

This document provides a comprehensive overview of the security architecture, components, and their interconnections in the speech therapy backend system.

---

## 📋 Table of Contents

1. [Security Overview](#security-overview)
2. [Security Components](#security-components)
3. [Data Flow & Security Layers](#data-flow--security-layers)
4. [Component Interconnections](#component-interconnections)
5. [Security Configuration](#security-configuration)
6. [Monitoring & Compliance](#monitoring--compliance)
7. [Implementation Details](#implementation-details)

---

## 🛡️ Security Overview

The security architecture implements **defense in depth** with multiple layers of protection:

```
┌─────────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser/App)                       │
└─────────────────────────────┬───────────────────────────────────┘
                            │ HTTPS/TLS
┌─────────────────────────────▼───────────────────────────────────┐
│                    TRANSPORT SECURITY                          │
│  • SSL/TLS Encryption    • Security Headers    • HSTS          │
└─────────────────────────────┬───────────────────────────────────┘
                            │
┌─────────────────────────────▼───────────────────────────────────┐
│                  APPLICATION SECURITY                          │
│  • JWT Authentication   • RBAC Authorization   • CORS          │
└─────────────────────────────┬───────────────────────────────────┘
                            │
┌─────────────────────────────▼───────────────────────────────────┐
│                    DATA SECURITY                               │
│  • AES-256-GCM Encryption  • Secure File Handling             │
└─────────────────────────────┬───────────────────────────────────┘
                            │
┌─────────────────────────────▼───────────────────────────────────┐
│                   MONITORING & AUDIT                           │
│  • Comprehensive Logging   • Suspicious Activity Detection     │
└─────────────────────────────┬───────────────────────────────────┘
                            │
┌─────────────────────────────▼───────────────────────────────────┐
│                    DATABASE SECURITY                           │
│  • Encrypted Storage      • Secure Connections                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔧 Security Components

### 1. 🔐 Authentication System (JWT)

**Location**: `controllers/auth.controller.js`, `middleware/auth.js`

**What it does**:
- Validates user credentials using bcrypt password hashing
- Generates secure JWT tokens for authenticated sessions
- Verifies token validity on protected routes

**How it works**:
```javascript
// Login Process
1. User submits email/password
2. System verifies credentials against database
3. Bcrypt compares hashed passwords
4. JWT token generated with user context
5. Token returned to client for future requests

// Authentication Middleware
1. Extract JWT token from Authorization header
2. Verify token signature and expiration
3. Decode user information from token payload
4. Attach user context to request object
```

**Security Features**:
- Bcrypt password hashing (12 rounds)
- JWT tokens with 24-hour expiration
- Secure token signing with HMAC SHA-256
- Failed login attempt logging

### 2. 👑 Role-Based Access Control (RBAC)

**Location**: `middleware/auth.js`, `routes/api/v1/*.routes.js`

**What it does**:
- Controls access to resources based on user roles
- Implements hierarchical permissions (Admin > Therapist > Patient)
- Protects sensitive endpoints and data

**Role Hierarchy**:
```
Admin (Full Access)
├── User Management
├── System Configuration
├── Audit Log Access
└── All Therapist & Patient capabilities

Therapist (Healthcare Provider)
├── Assigned Patient Access
├── Session Management
├── Biometric Data Access
└── Progress Tracking

Patient (Limited Access)
├── Own Profile Access
├── Own Session Data
├── Assigned Exercises
└── Own Biometric Data
```

**How it works**:
```javascript
// Middleware Chain
Request → JWT Authentication → Role Verification → Resource Access

// Permission Checks
- isAdmin(): Requires 'admin' role
- isTherapist(): Requires 'therapist' or 'admin' role
- isPatient(): Requires any authenticated role
- canAccessPatientData(): Verifies patient ownership or therapist assignment
```

### 3. 🔒 AES-256-GCM File Encryption

**Location**: `services/secureFileUpload.js`

**What it does**:
- Encrypts all biometric data files before storage
- Ensures data confidentiality and integrity
- Automatic cleanup of temporary files

**How it works**:
```javascript
// Encryption Process
1. Generate random 256-bit encryption key
2. Generate unique 96-bit initialization vector (IV)
3. Encrypt file content using AES-256-GCM
4. Generate authentication tag for integrity
5. Store encrypted file with metadata
6. Delete original unencrypted file

// File Structure
encrypted_file = {
    iv: '96-bit random value',
    tag: 'authentication tag',
    data: 'encrypted file content'
}
```

**Security Features**:
- AES-256-GCM authenticated encryption
- Unique IV per file encryption
- Integrity verification through authentication tags
- Secure key management
- Automatic temporary file cleanup

### 4. 📋 Comprehensive Audit Logging

**Location**: `middleware/auditLogger.js`

**What it does**:
- Records all security-relevant events
- Tracks user activities for compliance
- Detects suspicious behavior patterns

**Logged Events**:
```javascript
Authentication Events:
- LOGIN_SUCCESS / LOGIN_FAILED
- REGISTRATION_ATTEMPTS
- TOKEN_VALIDATION

Administrative Events:
- ADMIN_ACCESS to restricted endpoints
- USER_MANAGEMENT actions
- SYSTEM_CONFIGURATION changes

File Operations:
- FILE_UPLOAD (biometric data)
- FILE_DOWNLOAD (encrypted data access)
- FILE_DELETE (data removal)

Security Events:
- SUSPICIOUS_ACTIVITY_DETECTED
- SECURITY_POLICY_VIOLATIONS
- SERVER_START / SERVER_SHUTDOWN

API Events:
- API_REQUEST (all endpoint access)
- PERMISSION_DENIED events
```

**How it works**:
```javascript
// Audit Flow
1. Event occurs (login, file upload, etc.)
2. Audit middleware captures event details
3. Event data enriched with context:
   - User information
   - IP address and User-Agent
   - Timestamp and endpoint
   - Action-specific metadata
4. Data stored in AuditLog database table
5. Real-time console logging for monitoring
```

### 5. 🚨 Suspicious Activity Detection

**Location**: `middleware/auditLogger.js` (suspiciousActivityDetection)

**What it does**:
- Monitors incoming requests for malicious patterns
- Automatically logs security threats
- Provides real-time threat awareness

**Detection Patterns**:
```javascript
Script Injection:
- <script>, javascript:, onload, onclick
- eval(), document.cookie access

SQL Injection:
- union select, insert into
- drop table, delete from

Path Traversal:
- ../../../etc/passwd
- /proc/self access

Content Analysis:
- Large payloads (>1MB)
- Suspicious user agents
- Multiple failed attempts
```

### 6. 🔒 HTTPS/TLS Security

**Location**: `config/https.js`, `secure-server.js`

**What it does**:
- Encrypts all data in transit
- Enforces secure communication protocols
- Implements security headers

**Security Features**:
```javascript
TLS Configuration:
- TLS 1.2+ enforcement
- Strong cipher suites
- Perfect Forward Secrecy

Security Headers:
- Strict-Transport-Security (HSTS)
- Content-Security-Policy (CSP)
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff

Certificate Management:
- Self-signed for development
- CA-signed for production
- Automatic expiration monitoring
```

---

## 🔄 Data Flow & Security Layers

### Secure File Upload Process

```mermaid
graph TD
    A[Client Upload Request] --> B[JWT Authentication]
    B --> C[Role Authorization]
    C --> D[File Validation]
    D --> E[Temporary File Storage]
    E --> F[AES-256-GCM Encryption]
    F --> G[Encrypted File Storage]
    G --> H[Database Metadata Save]
    H --> I[Cleanup Temporary File]
    I --> J[Audit Log Entry]
    J --> K[Response to Client]
    
    style A fill:#e1f5fe
    style F fill:#fce4ec
    style J fill:#f3e5f5
```

### Authentication & Authorization Flow

```mermaid
graph TD
    A[Login Request] --> B[Credential Validation]
    B --> C{Valid Credentials?}
    C -->|Yes| D[Generate JWT Token]
    C -->|No| E[Log Failed Attempt]
    D --> F[Return Token to Client]
    E --> G[Security Alert]
    
    H[Protected Request] --> I[Extract JWT Token]
    I --> J{Valid Token?}
    J -->|Yes| K[Check Role Permissions]
    J -->|No| L[Return 401 Unauthorized]
    K --> M{Authorized?}
    M -->|Yes| N[Process Request]
    M -->|No| O[Return 403 Forbidden]
    
    style B fill:#e8f5e8
    style E fill:#ffebee
    style G fill:#fff3e0
```

---

## 🔗 Component Interconnections

### Security Middleware Stack

```javascript
// Request Processing Order
app.use(helmet())                    // 1. Security headers
app.use(auditRequestMiddleware)      // 2. Request logging
app.use(suspiciousActivityDetection) // 3. Threat detection
app.use(authenticateToken)           // 4. Authentication
app.use(isAdmin/isTherapist)         // 5. Authorization
app.use(secureFileUpload)            // 6. File handling
```

### Database Security Integration

```sql
-- User Authentication Table
users (
    id, email, password_hash, role, 
    is_active, created_at, updated_at
)

-- Audit Logging Table
audit_logs (
    id, user_id, action, ip_address, user_agent,
    details (JSON), created_at
)

-- Encrypted File Metadata
biometric_data (
    id, session_id, data_type, encrypted_file_path,
    file_size, encrypted_file_size, original_filename,
    mime_type, metadata (JSON), created_at
)
```

### Configuration Dependencies

```javascript
// Environment Configuration
Database: {
    host, port, name, user, password
    pool_max, pool_min, pool_idle
}

Security: {
    jwt_secret,           // JWT token signing
    encryption_key,       // AES file encryption
    bcrypt_rounds,        // Password hashing
    ssl_cert_path,        // HTTPS certificates
}

Server: {
    port, https_port,
    trust_proxy,          // Reverse proxy setup
    cors_origins,         // Cross-origin settings
}
```

---

## ⚙️ Security Configuration

### Environment Variables (.env)

```bash
# Database Security
DB_HOST=localhost
DB_PORT=3306
DB_NAME=secure_speech_therapy
DB_USER=speech_therapy_user
DB_PASSWORD=your_secure_password

# Encryption & Authentication
JWT_SECRET=your_256_bit_secret_key_for_jwt_signing
ENCRYPTION_KEY=your_32_byte_encryption_key_for_aes

# Server Configuration
NODE_ENV=production
PORT=3000
HTTPS_PORT=3443
TRUST_PROXY=1

# Security Settings
BCRYPT_ROUNDS=12
JWT_EXPIRES_IN=24h
MAX_FILE_SIZE=50mb
```

### Security Headers Configuration

```javascript
// Helmet Security Headers
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"],
            upgradeInsecureRequests: []
        }
    },
    hsts: {
        maxAge: 31536000,        // 1 year
        includeSubDomains: true,
        preload: true
    }
}));
```

---

## 📊 Monitoring & Compliance

### Real-Time Security Monitoring

```javascript
// Console Output Examples
✅ [AUDIT] LOGIN_SUCCESS: admin@example.com from 192.168.1.100
❌ [AUDIT] LOGIN_FAILED: invalid_password for user@example.com
🔒 [FILE AUDIT] UPLOAD: patient@example.com - audio_session_123.wav
🚨 [SECURITY AUDIT] SUSPICIOUS_ACTIVITY: XSS pattern detected
🛡️ [ADMIN AUDIT] ACCESS: admin@example.com accessed /api/v1/admin/users
```

### Compliance Features

**HIPAA Compliance**:
- Encrypted data storage (AES-256-GCM)
- Comprehensive audit trails
- Role-based access controls
- Secure data transmission (HTTPS/TLS)

**SOC 2 Type II**:
- Complete activity logging
- Security event monitoring
- Access control verification
- Change management tracking

**GDPR Compliance**:
- Data encryption at rest and in transit
- Audit trails for data access
- Role-based data access controls
- Secure data deletion capabilities

---

## 🔍 Implementation Details

### File Encryption Implementation

```javascript
// services/secureFileUpload.js
class SecureFileUploadService {
    async encryptFile(buffer, filename) {
        // Generate unique encryption key and IV
        const key = crypto.randomBytes(32);     // 256-bit key
        const iv = crypto.randomBytes(12);      // 96-bit IV for GCM
        
        // Create cipher with AES-256-GCM
        const cipher = crypto.createCipherGCM('aes-256-gcm', key, iv);
        
        // Encrypt file data
        const encrypted = Buffer.concat([
            cipher.update(buffer),
            cipher.final()
        ]);
        
        // Get authentication tag
        const authTag = cipher.getAuthTag();
        
        return { encrypted, key, iv, authTag };
    }
}
```

### Audit Logging Implementation

```javascript
// middleware/auditLogger.js
const logAuthEvent = async (action, req, additionalData = {}) => {
    const auditData = {
        user_id: additionalData.userId || null,
        action: action,
        ip_address: req.ip || 'Unknown',
        user_agent: req.get('User-Agent') || 'Unknown',
        details: {
            timestamp: new Date().toISOString(),
            endpoint: req.originalUrl,
            method: req.method,
            ...additionalData
        }
    };
    
    await AuditLog.create(auditData);
    console.log(`✅ [AUDIT] ${action}: ${auditData.details.email || 'Anonymous'}`);
};
```

### RBAC Implementation

```javascript
// middleware/auth.js
const isAdmin = (req, res, next) => {
    if (req.user && req.user.role === 'admin') {
        return next();
    }
    
    logSecurityEvent('UNAUTHORIZED_ADMIN_ACCESS', req, {
        userRole: req.user?.role,
        severity: 'HIGH'
    });
    
    return res.status(403).json({
        error: 'Admin access required',
        message: 'This endpoint requires administrator privileges'
    });
};
```

---

## 🚀 Security Benefits

### For Healthcare Compliance
- **HIPAA**: Complete PHI protection through encryption and access controls
- **SOC 2**: Comprehensive audit trails and security controls
- **GDPR**: Privacy by design with encrypted data handling

### For Cybersecurity
- **Defense in Depth**: Multiple security layers protect against various attack vectors
- **Zero Trust**: Every request authenticated and authorized
- **Threat Detection**: Real-time monitoring for suspicious activities

### For Operations
- **Audit Trail**: Complete visibility into system access and data handling
- **Compliance Reporting**: Automated security event collection
- **Incident Response**: Detailed logs for security investigations

---

## 📚 Security API Endpoints

### Authentication Endpoints
```
POST /api/v1/auth/register    # User registration with password hashing
POST /api/v1/auth/login       # JWT token generation
```

### Encrypted File Endpoints
```
POST /api/v1/biometric/upload      # AES-encrypted file upload
GET  /api/v1/biometric/:id/download # Decrypted file download
DELETE /api/v1/biometric/:id       # Secure file deletion
```

### Admin Security Endpoints
```
GET /api/v1/admin/audit-logs       # Security event logs
GET /api/v1/admin/users            # User management
GET /api/v1/biometric/storage/stats # Encryption statistics
```

---

## 🔧 Troubleshooting Security Issues

### Common Issues and Solutions

**SSL Certificate Problems**:
```bash
# Generate development certificates
node generate-ssl-cert.js

# Check certificate validity
openssl x509 -in ssl/certificate.pem -text -noout
```

**JWT Token Issues**:
```javascript
// Verify token manually
const jwt = require('jsonwebtoken');
const decoded = jwt.verify(token, process.env.JWT_SECRET);
```

**File Encryption Errors**:
```javascript
// Check encryption key
console.log('Encryption key length:', process.env.ENCRYPTION_KEY.length);
// Should be 32 bytes for AES-256
```

**Database Connection Security**:
```javascript
// Test secure connection
npm run test:db
```

---

This security architecture provides enterprise-grade protection suitable for healthcare applications handling sensitive biometric data. Each component works together to create a comprehensive security ecosystem that protects data at rest, in transit, and during processing while maintaining detailed audit trails for compliance requirements.