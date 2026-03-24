# Database Setup Commands

This document provides exact terminal commands to set up the MariaDB database for the Speech Therapy application.

## Prerequisites

- MariaDB or MySQL installed on your system
- Administrator access to the database

## Step-by-Step Setup

### 1. Log into MariaDB as root user

```bash
# On Windows (Command Prompt or PowerShell)
mysql -u root -p

# On macOS/Linux
mysql -u root -p

# If MariaDB is installed with a different command:
mariadb -u root -p
```

### 2. Execute database setup commands

Once logged into the MariaDB console, copy and paste these commands:

```sql
-- Create the database
CREATE DATABASE IF NOT EXISTS secure_speech_therapy 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Create the application user (replace 'your_secure_password' with a strong password)
CREATE USER IF NOT EXISTS 'speech_user'@'localhost' IDENTIFIED BY 'your_secure_password';

-- Grant minimal necessary privileges
GRANT SELECT, INSERT, UPDATE, DELETE ON secure_speech_therapy.* TO 'speech_user'@'localhost';

-- Apply changes
FLUSH PRIVILEGES;

-- Verify user creation
SELECT User, Host FROM mysql.user WHERE User = 'speech_user';

-- Exit MariaDB console
EXIT;
```

### 3. Create database tables

Run this command from your terminal (not in MariaDB console):

```bash
# Navigate to the backend directory
cd "d:\AI-Based Speech Therapy\backend"

# Execute the schema file
mysql -u speech_user -p secure_speech_therapy < database/schema.sql
```

### 4. Verify installation

Log back into MariaDB to verify tables were created:

```bash
mysql -u speech_user -p secure_speech_therapy
```

Then run these verification commands:

```sql
-- Show all tables
SHOW TABLES;

-- Verify table structure
DESCRIBE users;
DESCRIBE biometric_data;
DESCRIBE therapy_sessions;
DESCRIBE audit_logs;

-- Exit
EXIT;
```

## Important Security Notes

1. **Replace the default password**: Change 'your_secure_password' to a strong, unique password
2. **Store credentials securely**: Add the password to your `.env` file (never commit to version control)
3. **Minimal privileges**: The user only has SELECT, INSERT, UPDATE, DELETE permissions (no DROP, CREATE, ALTER)

## Troubleshooting

### Common Issues:

**"Access denied for user 'root'"**
- Ensure MariaDB service is running
- Try: `mysql -u root` (without password) if no root password is set

**"Database 'secure_speech_therapy' doesn't exist"**
- Make sure you ran the CREATE DATABASE command first
- Verify database name spelling

**"Unknown database 'secure_speech_therapy'"**
- The schema.sql file expects the database to exist first
- Run the database setup commands before the schema commands

### Testing Connection:

```bash
# Test the application user connection
mysql -u speech_user -p secure_speech_therapy -e "SHOW TABLES;"
```

If this command works without errors, your database setup is complete!