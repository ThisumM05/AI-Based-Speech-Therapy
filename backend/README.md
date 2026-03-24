# Secure Speech Therapy Backend

A production-ready backend API for the Secure AI-Based Speech Therapy Web Application, built with Node.js, Express.js, and MariaDB.

## 🎯 Features

- **Secure Architecture**: Modern Express.js server with security middleware (Helmet, CORS)
- **Database Integration**: MariaDB/MySQL with Sequelize ORM
- **Data Encryption**: AES-256-GCM encryption for biometric data
- **API Versioning**: RESTful API with versioning support (`/api/v1/`)
- **Health Monitoring**: Built-in health check endpoints
- **Testing Suite**: Comprehensive Jest test coverage
- **Environment Configuration**: Secure environment variable management
- **Cross-Platform**: Compatible with Windows, macOS, and Linux

## 📋 Prerequisites

Before installing the application, ensure you have the following installed on your system:

### 1. Node.js (Required)
- **Version**: 16.0.0 or higher
- **Download**: [https://nodejs.org/](https://nodejs.org/)
- **Verify installation**: Open terminal and run:
  ```bash
  node --version
  npm --version
  ```

### 2. MariaDB or MySQL (Required)
Choose one of the following:

#### Option A: MariaDB (Recommended)
- **Download**: [https://mariadb.org/download/](https://mariadb.org/download/)
- **Windows**: Download the MSI installer
- **macOS**: Use Homebrew: `brew install mariadb`
- **Linux**: Use package manager: `sudo apt-get install mariadb-server`

#### Option B: MySQL
- **Download**: [https://dev.mysql.com/downloads/](https://dev.mysql.com/downloads/)
- **Follow**: Standard installation instructions for your OS

### 3. Git (Optional but recommended)
- **Download**: [https://git-scm.com/](https://git-scm.com/)

---

## 🚀 Installation Guide

Follow these steps exactly to set up the backend on your machine:

### Step 1: Download the Project

```bash
# If you have Git installed:
git clone <repository-url>
cd "AI-Based Speech Therapy/backend"

# Or download and extract the ZIP file to:
# "AI-Based Speech Therapy/backend"
```

### Step 2: Install Dependencies

Open terminal in the backend folder and run:

```bash
npm install
```

This will install all required dependencies including Express.js, MariaDB drivers, and security packages.

### Step 3: Set Up the Database

#### 3.1 Start MariaDB Service

**Windows:**
- Open "Services" or start MariaDB from the Start Menu

**macOS:**
```bash
brew services start mariadb
```

**Linux:**
```bash
sudo systemctl start mariadb
```

#### 3.2 Log into MariaDB

Open terminal and connect to MariaDB:

```bash
# For MariaDB:
mysql -u root -p

# For MySQL:
mysql -u root -p
```

Enter your root password when prompted.

#### 3.3 Create Database and User

Copy and paste these commands **one by one** into the MariaDB console:

```sql
-- Create the database
CREATE DATABASE IF NOT EXISTS secure_speech_therapy 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Create application user (CHANGE THE PASSWORD!)
CREATE USER IF NOT EXISTS 'speech_user'@'localhost' IDENTIFIED BY 'YOUR_SECURE_PASSWORD_HERE';

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON secure_speech_therapy.* TO 'speech_user'@'localhost';

-- Apply changes
FLUSH PRIVILEGES;

-- Exit MariaDB
EXIT;
```

⚠️ **IMPORTANT**: Replace `YOUR_SECURE_PASSWORD_HERE` with a strong password of your choice!

#### 3.4 Create Database Tables

Run this command from your terminal (not in MariaDB):

```bash
mysql -u speech_user -p secure_speech_therapy < database/schema.sql
```

Enter the password you created for `speech_user` when prompted.

### Step 4: Configure Environment Variables

#### 4.1 Create Environment File

Copy the example environment file:

```bash
# Windows Command Prompt:
copy .env.example .env

# Windows PowerShell:
Copy-Item .env.example .env

# macOS/Linux:
cp .env.example .env
```

#### 4.2 Edit Environment File

Open the `.env` file in a text editor and update these **required** fields:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_NAME=secure_speech_therapy
DB_USER=speech_user
DB_PASSWORD=YOUR_SECURE_PASSWORD_HERE

# Security Keys (Generate new ones!)
JWT_SECRET=your_jwt_secret_key_minimum_256_bits
AES_SECRET_KEY=your_aes_encryption_key_exactly_32_bytes
```

#### 4.3 Generate Security Keys

Run these commands to generate secure keys:

```bash
# Generate JWT Secret:
node -e "console.log('JWT_SECRET=' + require('crypto').randomBytes(64).toString('hex'))"

# Generate AES Secret Key:
node -e "console.log('AES_SECRET_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
```

Copy the output and paste into your `.env` file.

### Step 5: Test the Setup

#### 5.1 Test Database Connection

```bash
npm run test:db
```

You should see:
```
✅ Database connection has been established successfully.
✅ Database permissions verified.
✅ All database tests passed successfully!
```

#### 5.2 Run Tests

```bash
npm test
```

All tests should pass. If any fail, check your configuration.

### Step 6: Start the Server

#### Development Mode (with auto-restart):
```bash
npm run dev
```

#### Production Mode:
```bash
npm start
```

You should see:
```
🎉 Server started successfully!
🌐 Server running on port 3000
📱 Environment: development
🔗 API Base URL: http://localhost:3000/api/v1
❤️  Health Check: http://localhost:3000/api/health
✅ Backend is ready to receive requests!
```

---

## 🔍 Verification

Test that everything is working by visiting these URLs in your browser:

1. **Main API**: http://localhost:3000/
2. **Health Check**: http://localhost:3000/api/health
3. **API v1**: http://localhost:3000/api/v1/
4. **Test Endpoint**: http://localhost:3000/api/v1/users/test

All should return JSON responses without errors.

---

## 📚 Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the server in production mode |
| `npm run dev` | Start the server in development mode (auto-restart) |
| `npm test` | Run the complete test suite |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run tests with coverage report |
| `npm run test:db` | Test database connection only |

---

## 🔧 Troubleshooting

### Port Already in Use
```bash
Error: Port 3000 is already in use
```
**Solution**: Change `PORT=3001` in `.env` file or stop other applications using port 3000.

### Database Connection Failed
```bash
❌ Unable to connect to the database
```
**Solutions**:
1. Verify MariaDB service is running
2. Check database credentials in `.env`
3. Ensure the database `secure_speech_therapy` exists
4. Verify the user `speech_user` has proper permissions

### Permission Denied
```bash
Access denied for user 'speech_user'
```
**Solution**: Re-run the database user creation commands with the correct password.

### Module Not Found
```bash
Error: Cannot find module 'express'
```
**Solution**: Run `npm install` to install dependencies.

### Authentication Required
```bash
❌ Missing required environment variables: JWT_SECRET, AES_SECRET_KEY
```
**Solution**: Ensure your `.env` file has all required variables with proper values.

---

## 🏗️ Project Structure

```
backend/
├── config/                 # Configuration files
│   ├── database.js         # Database connection setup
│   └── index.js            # Main configuration loader
├── controllers/            # Request handlers
│   └── user.controller.js  # User-related endpoints
├── models/                 # Sequelize database models
│   ├── User.js             # User model
│   ├── BiometricData.js    # Biometric data model
│   ├── TherapySession.js   # Therapy session model
│   ├── AuditLog.js         # Audit logging model
│   └── index.js            # Models initialization
├── routes/                 # API route definitions
│   └── api/
│       ├── index.js        # Main API router
│       └── v1/             # API version 1
│           ├── index.js    # v1 router
│           └── user.routes.js # User routes
├── middleware/             # Custom middleware (future use)
├── services/               # Business logic (future use)
├── utils/                  # Utility functions
│   └── encryption.js       # Biometric data encryption
├── database/               # Database setup files
│   ├── schema.sql          # Database schema
│   ├── setup-database.sql  # Database setup commands
│   ├── COMMANDS.md         # Database setup guide
│   └── test-connection.js  # Connection testing
├── tests/                  # Test files
│   ├── setup.js            # Jest configuration
│   ├── api.test.js         # API endpoint tests
│   ├── database.test.js    # Database tests
│   └── encryption.test.js  # Encryption tests
├── server.js               # Main server file
├── package.json            # Dependencies and scripts
├── .env.example            # Environment template
└── README.md               # This file
```

---

## 🔐 Security Features

- **Helmet.js**: Security headers protection
- **CORS**: Cross-origin request security
- **Input Validation**: Express-validator for request validation
- **Data Encryption**: AES-256-GCM for biometric data
- **Environment Security**: No hardcoded credentials
- **SQL Injection Prevention**: Sequelize ORM protection
- **Error Handling**: Comprehensive error management

---

## 🌐 API Endpoints

### Base Information
- `GET /` - API information
- `GET /api/health` - Health check

### API Version 1
- `GET /api/v1/` - API v1 information
- `GET /api/v1/docs` - API documentation
- `GET /api/v1/users/test` - User routes test endpoint

*Additional endpoints will be added as development progresses.*

---

## 📞 Support

If you encounter any issues during installation or setup:

1. **Check the troubleshooting section** above
2. **Verify all prerequisites** are installed correctly
3. **Review the installation steps** to ensure nothing was missed
4. **Check the console output** for specific error messages

---

## 📄 License

This project is licensed under the ISC License.

---

**✅ Your Secure Speech Therapy Backend is now ready for development!**