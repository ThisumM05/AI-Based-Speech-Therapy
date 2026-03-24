-- ========================
-- MARIADB DATABASE SETUP
-- ========================
-- This file contains commands to set up the MariaDB database
-- Run these commands in order using the MariaDB command line

-- 1. CREATE DATABASE
CREATE DATABASE IF NOT EXISTS secure_speech_therapy 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- 2. CREATE DEDICATED DATABASE USER
-- Replace 'your_secure_password' with a strong password
CREATE USER IF NOT EXISTS 'speech_user'@'localhost' IDENTIFIED BY 'your_secure_password';

-- 3. GRANT MINIMAL PRIVILEGES (Only what's needed for the application)
GRANT SELECT, INSERT, UPDATE, DELETE ON secure_speech_therapy.* TO 'speech_user'@'localhost';

-- 4. OPTIONAL: Allow connections from other hosts (for production deployment)
-- Uncomment the next two lines if you need remote access
-- CREATE USER IF NOT EXISTS 'speech_user'@'%' IDENTIFIED BY 'your_secure_password';
-- GRANT SELECT, INSERT, UPDATE, DELETE ON secure_speech_therapy.* TO 'speech_user'@'%';

-- 5. FLUSH PRIVILEGES
FLUSH PRIVILEGES;

-- 6. VERIFY USER CREATION
SELECT User, Host FROM mysql.user WHERE User = 'speech_user';

-- 7. SHOW GRANTED PRIVILEGES
SHOW GRANTS FOR 'speech_user'@'localhost';