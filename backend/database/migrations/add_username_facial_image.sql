-- ===================================
-- MIGRATION: Add username and facial_image to users table
-- ===================================
-- Description: Update users table for new authentication flow
--              - Add username column for login
--              - Add facial_image column for optional biometric storage
--
-- Run with: mysql -u speech_user -pSpeechTherapy2024! secure_speech_therapy < add_username_facial_image.sql
-- Or with root: mysql -u root -p secure_speech_therapy < add_username_facial_image.sql

USE secure_speech_therapy;

-- =====================
-- Add username column
-- =====================
-- Check if column exists before adding
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'secure_speech_therapy' 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'username'
);

SET @sql = IF(
    @col_exists = 0,
    'ALTER TABLE users ADD COLUMN username VARCHAR(100) NULL UNIQUE COMMENT "Unique username for authentication"',
    'SELECT "Column username already exists, skipping..." AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- =====================
-- Add index on username
-- =====================
SET @idx_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.STATISTICS 
    WHERE TABLE_SCHEMA = 'secure_speech_therapy' 
    AND TABLE_NAME = 'users' 
    AND INDEX_NAME = 'idx_username'
);

SET @sql = IF(
    @idx_exists = 0,
    'CREATE UNIQUE INDEX idx_username ON users(username)',
    'SELECT "Index idx_username already exists, skipping..." AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- =====================
-- Add facial_image column
-- =====================
SET @col_exists = (
    SELECT COUNT(*) 
    FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_SCHEMA = 'secure_speech_therapy' 
    AND TABLE_NAME = 'users' 
    AND COLUMN_NAME = 'facial_image'
);

SET @sql = IF(
    @col_exists = 0,
    'ALTER TABLE users ADD COLUMN facial_image LONGBLOB NULL COMMENT "Base64 encoded or binary facial image for biometric authentication"',
    'SELECT "Column facial_image already exists, skipping..." AS message'
);

PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- =====================
-- Verification
-- =====================
SELECT 
    'Migration completed successfully!' AS status,
    VERSION() AS mariadb_version,
    NOW() AS execution_time;

DESCRIBE users;

-- =====================
-- ROLLBACK (commented out - uncomment to undo migration)
-- =====================
-- To rollback this migration, uncomment and run:

-- DROP INDEX IF EXISTS idx_username ON users;
-- ALTER TABLE users DROP COLUMN IF EXISTS username;
-- ALTER TABLE users DROP COLUMN IF EXISTS facial_image;
