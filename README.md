# AI-Based Speech Therapy Web Application

A secure, production-ready web application for AI-powered speech therapy with comprehensive security features and real-time analysis.

## 🚀 Features

### Security
- ✅ **AES-256-GCM Encryption** - All sensitive data encrypted at rest
- ✅ **JWT Authentication** - Secure token-based authentication
- ✅ **Bcrypt Password Hashing** - Industry-standard password encryption
- ✅ **RBAC (Role-Based Access Control)** - Patient, Therapist, Admin roles
- ✅ **Comprehensive Audit Logging** - All actions tracked with threat detection
- ✅ **HTTPS/SSL Support** - Encrypted data transmission

### AI Processing
- 🎙️ **Voice Analysis** - TensorFlow-powered speech recognition
- 📸 **Facial Analysis** - OpenCV facial coordination tracking
- 🎥 **Video Analysis** - Combined audio-visual processing
- 📊 **Real-time Progress Tracking** - Analytics and insights

### User Roles
- **Patient** - Submit recordings, view results, track progress
- **Therapist** - Review AI results, manage patients, create sessions
- **Admin** - User management, system configuration, audit logs

## 📋 Prerequisites

- Node.js (v14 or higher)
- MariaDB/MySQL database
- Python 3.8+ (for AI processing)
- npm or yarn

## 🛠️ Installation

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables (`.env`):
```env
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=speech_therapy_db
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
ENCRYPTION_KEY=your-32-byte-hex-encryption-key-here
NODE_ENV=development
```

4. Generate SSL certificates (for HTTPS):
```bash
node generate-ssl-cert.js
```

5. Start the backend server:
```bash
npm start
```

The backend API will be available at `https://localhost:3001/api/v1`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables (`.env`):
```env
REACT_APP_API_URL=http://localhost:3001/api/v1
REACT_APP_MAX_FILE_SIZE=52428800
REACT_APP_ALLOWED_FILE_TYPES=audio/wav,audio/mp3,audio/mpeg,video/mp4,video/webm,image/jpeg,image/png
```

4. Start the development server:
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

## 🏗️ Project Structure

### Backend
```
backend/
├── config/           # Database and configuration
├── models/           # Sequelize database models
├── routes/           # API route handlers
├── middleware/       # Authentication, RBAC, audit logging
├── services/         # AI processing, encryption services
├── utils/            # Helper functions
└── server.js         # Main server file
```

### Frontend
```
frontend/
├── public/           # Static files
├── src/
│   ├── components/   # React components
│   │   └── Auth/     # Login & Register pages
│   ├── store/        # Zustand state management
│   ├── utils/        # API client and utilities
│   ├── App.js        # Main app with routing
│   └── index.js      # Entry point
└── package.json
```

## 🔐 Security Features

### Encryption
- **AES-256-GCM** for encrypting audio files, facial images, and biometric data
- Automatic encryption before database storage
- Secure temporary decryption for AI processing
- Encrypted files immediately deleted after processing

### Authentication & Authorization
- **JWT tokens** with configurable expiration
- **Bcrypt** password hashing with salt rounds
- **Role-based permissions** enforced at API level
- Protected routes and middleware validation

### Audit Logging
- All database operations logged
- Failed login attempt tracking
- Suspicious activity detection
- User action history with timestamps

## 📡 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/profile` - Get user profile
- `PUT /api/v1/auth/profile` - Update profile

### AI Processing
- `POST /api/v1/ai/analyze/voice` - Analyze voice recording
- `POST /api/v1/ai/analyze/facial` - Analyze facial image
- `POST /api/v1/ai/analyze/video` - Analyze video file
- `GET /api/v1/ai/results` - Get analysis results
- `POST /api/v1/ai/results/:id/review` - Review results (Therapist)

### Patient
- `GET /api/v1/patient/sessions` - Get therapy sessions
- `GET /api/v1/patient/progress` - Get progress analytics
- `GET /api/v1/patient/biometric` - Get biometric data

### Therapist
- `GET /api/v1/therapist/patients` - Get patient list
- `POST /api/v1/therapist/sessions` - Create therapy session
- `GET /api/v1/therapist/reviews/pending` - Get pending reviews

### Admin
- `GET /api/v1/admin/users` - Get all users
- `PUT /api/v1/admin/users/:id` - Update user
- `DELETE /api/v1/admin/users/:id` - Delete user
- `GET /api/v1/admin/stats` - System statistics
- `GET /api/v1/admin/audit-logs` - Audit logs

## 🎨 Frontend Pages

### Authentication
- **Login Page** - Role selection, email/password authentication with JWT
- **Register Page** - Role-based registration with Bcrypt encryption badge

### Dashboards (Coming Soon)
- **Patient Dashboard** - Session history, progress charts, upload interface
- **Therapist Dashboard** - Patient management, pending reviews
- **Admin Dashboard** - User management, system stats, audit logs

## 🔬 Tech Stack

### Backend
- **Framework:** Node.js + Express
- **Database:** MariaDB with Sequelize ORM
- **Authentication:** JWT + Bcrypt
- **Encryption:** AES-256-GCM (crypto module)
- **AI Processing:** TensorFlow.js, OpenCV
- **File Upload:** Multer
- **Security:** Helmet, CORS, Rate Limiting

### Frontend
- **Framework:** React.js 18
- **Routing:** React Router DOM v6
- **State Management:** Zustand
- **HTTP Client:** Axios
- **UI:** Custom CSS with CSS Variables
- **Icons:** Lucide React
- **Notifications:** React Hot Toast

## 📊 Database Schema

### Users
- `id`, `fullName`, `email`, `password` (bcrypt), `role`, `isActive`

### BiometricData
- `id`, `userId`, `voicePattern`, `facialData`, `encrypted_data`, `encryptedAt`

### AIProcessingResults
- `id`, `userId`, `type`, `confidenceScore`, `phonemeAccuracy`, `articulationPattern`

### TherapySessions
- `id`, `patientId`, `therapistId`, `sessionDate`, `status`, `notes`

### AuditLogs
- `id`, `userId`, `action`, `tableName`, `threatLevel`, `ipAddress`, `timestamp`

## 🧪 Testing

### Test Database Connection
```bash
cd backend
npm run test:db
```

### Test Authentication
```bash
node test-auth.js
```

### Test RBAC
```bash
npm run test:rbac
```

## 🚀 Deployment

### Production Build (Frontend)
```bash
cd frontend
npm run build
```

### Environment Configuration
Update `.env` files with production values:
- Use strong JWT secrets
- Configure production database
- Set `NODE_ENV=production`
- Enable HTTPS in production

## 📝 License

This project is for educational purposes. All rights reserved.

## 🤝 Support

For issues or questions, please contact the development team.

---

**Built with ❤️ for secure, AI-powered speech therapy**
