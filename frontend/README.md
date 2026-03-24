# AI Speech Therapy - Frontend

React-based frontend for the AI Speech Therapy Web Application with Bootstrap 5 UI components.

## 🚀 Features

- **Secure Authentication**: JWT-based login and registration with role-based access control
- **Responsive Design**: Mobile-first design using React Bootstrap
- **Form Validation**: Client-side validation with React Hook Form and Yup
- **Password Strength**: Real-time password strength indicator
- **Protected Routes**: Route guards for authenticated access
- **Toast Notifications**: User-friendly notifications with React Hot Toast
- **Modern UI**: Clean, professional interface matching medical-grade standards

## 📋 Prerequisites

- Node.js 16.0 or higher
- npm 7.0 or higher
- Backend API running on `http://localhost:3000`

## 🔧 Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   - Copy `.env` file and update if needed
   - Default API URL: `http://localhost:3000/api/v1`

3. **Start development server**:
   ```bash
   npm start
   ```
   - Opens at `http://localhost:3000` (auto-opens in browser)
   - Hot reload enabled for development

## 📁 Project Structure

```
frontend/
├── public/
│   ├── index.html              # HTML template
│   └── manifest.json           # PWA manifest
├── src/
│   ├── components/
│   │   └── auth/
│   │       ├── Login.jsx       # Login page
│   │       ├── Register.jsx    # Registration page
│   │       └── PrivateRoute.jsx # Protected route wrapper
│   ├── context/
│   │   └── AuthContext.jsx     # Authentication state management
│   ├── pages/
│   │   └── Dashboard.jsx       # Dashboard (placeholder)
│   ├── services/
│   │   └── api.js              # Axios API client
│   ├── styles/
│   │   └── custom.css          # Custom CSS styles
│   ├── utils/
│   │   └── validators.js       # Form validation schemas
│   ├── App.jsx                 # Main app with routing
│   └── index.jsx               # React entry point
├── .env                        # Environment variables
├── .gitignore                  # Git ignore rules
└── package.json                # Dependencies
```

## 🎨 UI Components

### Login Page (`/login`)
- Role selection dropdown (Patient, Therapist, Admin)
- Email/username input with validation
- Password input with show/hide toggle
- "Forgot password" link
- JWT security badge
- HIPAA compliance notice

### Register Page (`/register`)
- Role toggle buttons (Patient/Therapist)
- Full name input with formatting
- Email validation
- Password with strength indicator
- Confirm password matching
- BCRYPT encryption badge
- Terms and privacy links

### Dashboard (`/dashboard`)
- Protected route (requires authentication)
- User profile display
- Logout functionality
- Placeholder for future features

## 🔐 Authentication Flow

1. **Registration**:
   - User fills registration form
   - Client-side validation (Yup schema)
   - POST `/api/v1/auth/register`
   - Success → Redirect to login
   - Error → Display validation errors

2. **Login**:
   - User enters credentials
   - POST `/api/v1/auth/login`
   - Receive JWT token (24h expiration)
   - Store token in localStorage
   - Redirect to dashboard

3. **Protected Access**:
   - PrivateRoute checks authentication
   - Axios interceptor adds JWT to requests
   - Token expiration → Auto-logout
   - Unauthorized → Redirect to login

4. **Logout**:
   - POST `/api/v1/auth/logout`
   - Clear localStorage
   - Clear auth state
   - Redirect to login

## 🛠️ Available Scripts

```bash
# Start development server (port 3000)
npm start

# Build for production
npm build

# Run tests
npm test

# Eject from Create React App (irreversible)
npm run eject
```

## 📦 Dependencies

### Core
- `react` (18.2.0) - UI library
- `react-dom` (18.2.0) - DOM rendering
- `react-router-dom` (6.22.0) - Routing

### UI Framework
- `bootstrap` (5.3.2) - CSS framework
- `react-bootstrap` (2.10.0) - React components
- `bootstrap-icons` (1.11.3) - Icon library

### Forms & Validation
- `react-hook-form` (7.50.1) - Form handling
- `yup` (1.3.3) - Validation schemas
- `@hookform/resolvers` (3.3.4) - Form resolvers

### HTTP & State
- `axios` (1.6.7) - HTTP client
- `react-hot-toast` (2.4.1) - Notifications

## 🔗 API Integration

All API calls use the centralized `api.js` service:

```javascript
import { authAPI } from './services/api';

// Login
const result = await authAPI.login(email, password);

// Register
const result = await authAPI.register(userData);

// Get profile
const profile = await authAPI.getProfile();
```

**API Endpoints**:
- `POST /auth/login` - User login
- `POST /auth/register` - User registration
- `GET /auth/profile` - Get user profile
- `PUT /auth/profile` - Update profile
- `PUT /auth/password` - Change password
- `POST /auth/logout` - Logout

**Headers**:
```
Content-Type: application/json
Authorization: Bearer <JWT_TOKEN>
```

## 🎯 Environment Variables

Create `.env` file in frontend root:

```env
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_NAME=AI Speech Therapy
```

## 🧪 Testing

To test the authentication flow:

1. **Start backend**:
   ```bash
   cd ../backend
   npm start
   ```

2. **Start frontend** (new terminal):
   ```bash
   npm start
   ```

3. **Test registration**:
   - Navigate to `http://localhost:3000/register`
   - Fill form with test data
   - Submit and verify success message
   - Check redirect to login

4. **Test login**:
   - Enter registered credentials
   - Verify JWT token in localStorage (DevTools)
   - Verify redirect to dashboard
   - Check user data in dashboard

5. **Test protected routes**:
   - Logout
   - Try accessing `/dashboard` directly
   - Verify redirect to login

6. **Test token expiration**:
   - Login
   - Wait 24 hours OR manually delete token
   - Refresh page
   - Verify auto-redirect to login

## 🎨 Customization

### Color Scheme
Edit `src/styles/custom.css`:

```css
:root {
  --primary-blue: #0066FF;     /* Primary color */
  --primary-dark: #0052CC;     /* Hover state */
  --success-green: #28A745;    /* Success messages */
  --error-red: #DC3545;        /* Error messages */
}
```

### Validation Rules
Edit `src/utils/validators.js`:

```javascript
export const passwordSchema = yup
  .string()
  .min(8, 'Minimum 8 characters')
  .matches(/regex/, 'Custom message');
```

## 🐛 Troubleshooting

### "Network Error" on login/register
- **Cause**: Backend not running or wrong API URL
- **Fix**: 
  1. Start backend: `cd ../backend && npm start`
  2. Verify `.env` has correct `REACT_APP_API_URL`
  3. Check CORS settings in backend

### "Token expired" immediately after login
- **Cause**: System clock mismatch or invalid JWT_SECRET
- **Fix**: 
  1. Check backend `JWT_SECRET` in `.env`
  2. Verify system time is correct
  3. Clear localStorage and re-login

### React app won't start
- **Cause**: Port 3000 already in use
- **Fix**: 
  1. Kill process on port 3000
  2. Or change port: `PORT=3001 npm start`

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🔒 Security Features

- **JWT Authentication**: Bearer token with 24h expiration
- **Password Validation**: Enforced complexity requirements
- **HTTPS Ready**: Production build supports HTTPS
- **XSS Protection**: React's built-in escaping
- **CSRF Protection**: SameSite cookies (backend)
- **Input Sanitization**: Form validation before submission

## 🚀 Production Build

```bash
# Build optimized production bundle
npm run build

# Serve build folder
npx serve -s build -l 3000
```

**Production checklist**:
- [x] Update `REACT_APP_API_URL` to production backend
- [x] Test all authentication flows
- [x] Verify responsive design on all devices
- [x] Check HTTPS certificate
- [x] Test token expiration handling

## 📄 License

Copyright © 2024 AI Speech Therapy Systems. All rights reserved.

## 🤝 Support

For issues or questions:
- Check backend logs for API errors
- Verify network requests in browser DevTools
- Review validation error messages
- Check authentication state in React DevTools

---

**Next Steps**:
1. ✅ Authentication pages complete
2. 🚧 Build patient dashboard
3. 🚧 Build therapist dashboard
4. 🚧 Build admin panel
5. 🚧 Implement AI upload interface
6. 🚧 Add progress tracking charts
