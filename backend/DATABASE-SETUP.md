# AI Therapy — Database Setup Guide

> This guide covers everything needed to set up the database on a **new machine** from scratch.  
> Follow the steps in order. The whole process takes about 5 minutes.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Project Installation](#2-project-installation)
3. [Environment Configuration](#3-environment-configuration)
4. [Database Setup](#4-database-setup)
5. [Seed Demo Data](#5-seed-demo-data)
6. [Start the Application](#6-start-the-application)
7. [Demo Login Credentials](#7-demo-login-credentials)
8. [Environment Variables Reference](#8-environment-variables-reference)
9. [Database Schema](#9-database-schema)
10. [Security Notes](#10-security-notes)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Prerequisites

Install the following before starting:

| Software | Version | Download |
|---|---|---|
| **Node.js** | v18 or higher | https://nodejs.org |
| **MariaDB** | v10.6 or higher | https://mariadb.org/download |
| **npm** | v9 or higher | Included with Node.js |
| **Git** | Any recent | https://git-scm.com |

### Verify installations

```bash
node --version     # should print v18.x.x or higher
npm --version      # should print 9.x.x or higher
mysql --version    # should print MariaDB ... or mysql ... 
```

### Make sure MariaDB is running

**Windows (Services):**
```
Win + R → services.msc → Find "MariaDB" → Right-click → Start
```

**Windows (Command Prompt as Administrator):**
```cmd
net start MariaDB
```

**PowerShell:**
```powershell
Start-Service -Name "MariaDB"
```

---

## 2. Project Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd "AI-Based Speech Therapy"

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

---

## 3. Environment Configuration

The `.env` file holds all sensitive configuration. **It is not included in the repository** — it must be created on each new machine.

### Option A — Automatic (recommended)

The setup script creates `.env` automatically:

```bash
cd backend
npm run db:setup
```

When prompted, the script will:
1. Copy `.env.example` to `.env`
2. Auto-generate secure cryptographic secrets (JWT, AES, Session)
3. Pause so you can fill in your database details

### Option B — Manual

```bash
cd backend
copy .env.example .env     # Windows CMD
# or
cp .env.example .env       # PowerShell / Git Bash
```

Then open `.env` and fill in the database block:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_NAME=secure_speech_therapy
DB_USER=speech_user
DB_PASSWORD=your_chosen_password_here
```

Generate the cryptographic secrets manually:

```bash
# JWT Secret (run in Node REPL or terminal)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# AES Key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Session Secret
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste each output into the corresponding `.env` line.

> ⚠️ **Never share or commit `.env` to version control. It is listed in `.gitignore`.**

---

## 4. Database Setup

Run the setup script from the `backend` folder:

```bash
cd backend
npm run db:setup
```

### What the script does

| Step | Action |
|---|---|
| **1** | Checks for `.env` — creates it if missing |
| **2** | Asks for your MariaDB root username and password (never saved) |
| **3** | Creates the `secure_speech_therapy` database if it does not exist |
| **4** | Creates the `speech_user` application account if it does not exist |
| **5** | Grants the app user minimal required privileges only |
| **6** | Loads all Sequelize models and creates all tables |
| **7** | Reconnects as the app user to confirm everything works |

### You can also pass credentials as arguments (skips interactive prompts)

```bash
node setup-database.js --root-user root --root-password "YourRootPass"
```

### Expected output

```
╔══════════════════════════════════════════════════════════════╗
║          AI THERAPY — DATABASE SETUP                        ║
╚══════════════════════════════════════════════════════════════╝

STEP 1 — Environment File
  ✅  .env already exists — skipping generation

STEP 2 — MariaDB Database & User
  ℹ️   Connecting as root to MariaDB at localhost:3306 …
  ✅  Connected as "root"
  ✅  Database "secure_speech_therapy" ready
  ✅  User "speech_user" ready
  ✅  Privileges granted to "speech_user" (principle of least privilege)
  ℹ️   Root connection closed — root credentials removed from memory

STEP 3 — Create Tables
  ℹ️   Loading models and syncing schema…
  ✅  Tables synced (8 models)
  ✅  Tables in "secure_speech_therapy": AuditLog, BiometricData, Exercise, ...

STEP 4 — Validation
  ✅  App user "speech_user" can connect
  ✅  MariaDB version: 10.11.x-MariaDB
```

---

## 5. Seed Demo Data

Once the database and tables exist, populate them with realistic test data:

```bash
cd backend
npm run db:seed
```

### What gets seeded

| Table | Records | Details |
|---|---|---|
| **Users** | 32 | 2 admins, 10 therapists, 20 patients |
| **PatientTherapistAssignment** | ~26 | Each patient assigned to 1–2 therapists |
| **Exercise** | 13 | Articulation, Fluency, Voice, Language categories |
| **TherapySession** | ~700 | 30–40 sessions per patient, last 6 months |
| **Message** | ~80 | AI feedback, exercise assignments, text check-ins |
| **BiometricData** | ~14 | Simulated encrypted voice/face records |
| **AuditLog** | 1,000 | Login events, session events, security events |

### Expected output

```
🌱 Starting database seeding...

🗑️  Deleting existing data...
   ✅ Deleted audit logs
   ✅ Deleted messages
   ✅ Deleted therapy sessions
   ✅ Deleted exercises
   ✅ Deleted users
✅ All existing data cleared!

👥 Creating users...
   ✅ Created 32 users (10 therapists, 20 patients)

🔗 Creating patient-therapist assignments...
   ✅ Created 26 patient-therapist assignments

🏋️  Creating exercises...
   ✅ Created 13 exercises

📅 Creating therapy sessions...
   ✅ Created 694 therapy sessions

💬 Creating therapist messages...
   ✅ Created 81 messages
...

🎉 Database Seeding Complete!
   • Users              : 32
   • Therapy Sessions   : 694
   • Biometric Records  : 14
   • Audit Logs         : 1,000
   • Assignments        : 26
   • Exercises          : 13
   • Messages           : 81
```

> ℹ️ Running `npm run db:seed` again will **delete all existing data** and reseed from scratch. It is safe to run multiple times.

---

## 6. Start the Application

### Backend

```bash
cd backend
npm start          # production mode
# or
npm run dev        # development mode (auto-restart on file changes)
```

Backend runs on: **http://localhost:3001**

### Frontend

```bash
cd frontend
npm start
```

Frontend runs on: **http://localhost:3000**

---

## 7. Demo Login Credentials

These accounts are created by the seed script:

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@speechtherapy.com` | `AdminPass123!` |
| **Admin 2** | `admin2@speechtherapy.com` | `AdminPass123!` |
| **Therapist** | `therapist@speechtherapy.com` | `TherapistPass123!` |
| **Patient** | `patient@speechtherapy.com` | `PatientPass123!` |

> ⚠️ **Change all passwords immediately in any production or shared environment.**

---

## 8. Environment Variables Reference

All variables are defined in `.env`. Use `.env.example` as the template.

### Required

| Variable | Example | Description |
|---|---|---|
| `DB_HOST` | `localhost` | MariaDB server hostname |
| `DB_PORT` | `3306` | MariaDB port |
| `DB_NAME` | `secure_speech_therapy` | Database name |
| `DB_USER` | `speech_user` | Application database user |
| `DB_PASSWORD` | `StrongPass123!` | Application database password |
| `JWT_SECRET` | *(128-char hex)* | Signs JWT tokens — must be 256+ bits |
| `AES_SECRET_KEY` | *(64-char hex)* | Encrypts biometric data — must be exactly 32 bytes |
| `SESSION_SECRET` | *(96-char hex)* | Signs session cookies |

### Optional (defaults provided)

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Backend server port |
| `NODE_ENV` | `development` | `development` or `production` |
| `DB_POOL_MAX` | `10` | Max DB connections in pool |
| `DB_POOL_MIN` | `0` | Min DB connections in pool |
| `DB_SSL` | `false` | Enable SSL for DB connections (set `true` in production) |
| `RATE_LIMIT_MAX` | `100` | Max API requests per 15-minute window |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed CORS origins |
| `LOG_LEVEL` | `info` | Logging verbosity |

---

## 9. Database Schema

The application uses 8 tables:

```
┌─────────────────────────────────────────────────────────────────┐
│  users                                                          │
│  id · full_name · email · password_hash · role · created_at    │
└──────────────────────────────┬──────────────────────────────────┘
                               │
         ┌─────────────────────┼──────────────────────┐
         │                     │                      │
         ▼                     ▼                      ▼
┌────────────────┐   ┌──────────────────┐   ┌──────────────────────────────┐
│ therapy_sessions│  │ biometric_data   │   │ patient_therapist_assignments │
│ id · user_id   │  │ id · user_id     │   │ id · patient_id · therapist_id│
│ ai_score       │  │ encrypted_voice  │   │ assigned_by · notes          │
│ therapist_notes│  │ encrypted_face   │   └──────────────────────────────┘
│ created_at     │  │ encryption_meta  │
└────────────────┘  └──────────────────┘
         │
         │
┌────────┴──────────────────────────────────────────────────────┐
│                                                               │
▼                               ▼                              ▼
┌──────────────────┐   ┌──────────────────┐   ┌────────────────────────┐
│ messages         │   │ exercises        │   │ audit_logs             │
│ id · from_id     │   │ id · name        │   │ id · user_id · action  │
│ to_id · body     │   │ category         │   │ ip_address · details   │
│ message_type     │   │ difficulty       │   │ created_at             │
│ exercise_id      │   │ duration_minutes │   └────────────────────────┘
│ ai_score         │   │ description      │
│ created_at       │   │ instructions     │
└──────────────────┘   └──────────────────┘
```

### User Roles

| Role | Dashboard | Capabilities |
|---|---|---|
| `patient` | Patient Dashboard | View sessions, view feedback, view exercises |
| `therapist` | Therapist Dashboard | Manage patients, send feedback, assign exercises |
| `admin` | Admin Dashboard | Manage all users, view audit logs, system settings |

---

## 10. Security Notes

### What the setup script follows

- **Root credentials never saved** — used only for the initial DB/user creation, then discarded from memory.
- **Principle of least privilege** — the app user (`speech_user`) is granted only `SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER`. No `SUPER`, `FILE`, or `GRANT OPTION`.
- **Generated secrets use CSPRNG** — `crypto.randomBytes()` (Node.js built-in, cryptographically secure).
- **`.env` written with mode `0600`** — owner read/write only.
- **Passwords hashed with bcrypt** — 12 salt rounds (OWASP recommended minimum).
- **Biometric data encrypted** — AES-256-GCM with per-record IV and authentication tag.

### What you must do in production

| Action | Why |
|---|---|
| Set `NODE_ENV=production` | Disables debug logging, enables security headers |
| Set `DB_SSL=true` | Encrypts all traffic between app and database |
| Change all seed passwords | Demo passwords are publicly known |
| Use a strong `DB_PASSWORD` | At least 16 characters, mixed case + numbers + symbols |
| Never commit `.env` | Already in `.gitignore` — double check before pushing |
| Rotate secrets periodically | Run `setup-database.js` to regenerate if compromised |

---

## 11. Troubleshooting

### `Cannot connect to MariaDB — ECONNREFUSED`

MariaDB is not running.

```powershell
# Windows PowerShell (as Administrator)
Start-Service -Name "MariaDB"

# Verify it is listening
Get-NetTCPConnection -LocalPort 3306 | Select-Object State
```

---

### `Access denied for user 'root'@'localhost'`

Wrong root password. If you forgot it:

```bash
# Stop MariaDB, start in safe mode (no auth)
mysqld_safe --skip-grant-tables &

# Connect without password
mysql -u root

# Reset password
FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY 'NewRootPassword123!';
exit;
```

---

### `Missing required .env keys: DB_PASSWORD`

The `.env` file exists but `DB_PASSWORD` is still the placeholder value.

```
# Open .env and set:
DB_PASSWORD=your_actual_password
```

---

### Tables already exist — `sync` fails

The setup script uses `force: false` which is safe. If you want to **wipe and recreate** all tables (⚠️ destroys all data):

```bash
# In the backend folder
node -e "
  require('dotenv').config();
  const { initializeDatabase } = require('./config/database');
  initializeDatabase().then(models => {
    const seq = models[Object.keys(models)[0]].sequelize;
    return seq.sync({ force: true });
  }).then(() => { console.log('Tables recreated'); process.exit(0); });
"
```

Then reseed:

```bash
npm run db:seed
```

---

### `faker is not defined` during seeding

Install the faker package:

```bash
cd backend
npm install @faker-js/faker
```

---

### Port 3001 already in use

```powershell
# Find and kill the process on 3001
$p = Get-NetTCPConnection -LocalPort 3001 -ErrorAction SilentlyContinue |
     Select-Object -ExpandProperty OwningProcess -First 1
if ($p) { Stop-Process -Id $p -Force; Write-Host "Killed PID $p" }
```

---

### Frontend cannot reach backend (`Network Error`)

Check that:
1. Backend is running on port `3001`
2. `CORS_ORIGINS` in `.env` includes `http://localhost:3000`
3. No firewall is blocking port `3001`

```bash
# Test backend health
curl http://localhost:3001/api/v1/health
# Should return: { "status": "ok" }
```

---

## Quick Reference Card

```
┌──────────────────────────────────────────────────────────┐
│  FIRST TIME SETUP (new machine)                         │
│                                                          │
│  1.  cd backend                                          │
│  2.  npm install                                         │
│  3.  npm run db:setup    ← creates DB, user, tables, .env│
│  4.  npm run db:seed     ← fills with demo data          │
│  5.  npm start           ← starts backend on :3001       │
│  6.  cd ../frontend && npm start  ← frontend on :3000    │
│                                                          │
│  RESET DATA (any time)                                   │
│  npm run db:seed         ← wipes + re-seeds everything   │
└──────────────────────────────────────────────────────────┘
```

---

*Document applies to AI Therapy v1.0 · MariaDB 10.6+ · Node.js 18+*
