-- ===================================
-- SECURE SPEECH THERAPY DATABASE SCHEMA
-- ===================================
-- Run this after setting up the database and user
-- Use: mysql -u speech_user -p secure_speech_therapy < schema.sql

USE secure_speech_therapy;

-- =====================
-- TABLE: users
-- =====================
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(100) NULL UNIQUE COMMENT 'Unique username for authentication',
    password_hash VARCHAR(255) NOT NULL,
    facial_image LONGBLOB NULL COMMENT 'Base64 encoded or binary facial image for biometric authentication',
    role ENUM('admin', 'therapist', 'patient') NOT NULL DEFAULT 'patient',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    failed_login_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMP NULL DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Indexes for performance
    INDEX idx_email (email),
    INDEX idx_username (username),
    INDEX idx_role (role),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB;

-- =====================
-- TABLE: biometric_data
-- =====================
CREATE TABLE IF NOT EXISTS biometric_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    encrypted_voice LONGTEXT,
    encrypted_face LONGTEXT,
    target_phrase TEXT COMMENT 'Phrase the patient was asked to say — used by Whisper scoring',
    encryption_metadata JSON,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    CONSTRAINT fk_biometric_user 
        FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE 
        ON UPDATE CASCADE,
        
    -- Indexes for performance
    INDEX idx_user_id (user_id),
    INDEX idx_uploaded_at (uploaded_at)
) ENGINE=InnoDB;

-- =====================
-- TABLE: therapy_sessions
-- =====================
CREATE TABLE IF NOT EXISTS therapy_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    ai_score DECIMAL(5,2) CHECK (ai_score >= 0 AND ai_score <= 100),
    therapist_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    CONSTRAINT fk_session_user 
        FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE CASCADE 
        ON UPDATE CASCADE,
        
    -- Indexes for performance
    INDEX idx_session_user_id (user_id),
    INDEX idx_session_created_at (created_at),
    INDEX idx_ai_score (ai_score)
) ENGINE=InnoDB;

-- =====================
-- TABLE: audit_logs
-- =====================
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    action VARCHAR(255) NOT NULL,
    ip_address VARCHAR(45), -- VARCHAR(45) to support IPv6
    details JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraint (nullable for system actions)
    CONSTRAINT fk_audit_user 
        FOREIGN KEY (user_id) 
        REFERENCES users(id) 
        ON DELETE SET NULL 
        ON UPDATE CASCADE,
        
    -- Indexes for performance
    INDEX idx_audit_user_id (user_id),
    INDEX idx_audit_action (action),
    INDEX idx_audit_created_at (created_at),
    INDEX idx_audit_ip (ip_address)
) ENGINE=InnoDB;

-- =====================
-- SHOW CREATED TABLES
-- =====================
SHOW TABLES;

-- =====================
-- VERIFY TABLE STRUCTURE
-- =====================
DESCRIBE users;
DESCRIBE biometric_data;
DESCRIBE therapy_sessions;
DESCRIBE audit_logs;