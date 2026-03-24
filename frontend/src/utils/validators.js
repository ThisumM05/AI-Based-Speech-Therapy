import * as yup from 'yup';

// Password validation schema
export const passwordSchema = yup
    .string()
    .required('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
        'Password must contain uppercase, lowercase, number, and special character (@$!%*?&)'
    );

// Username validation
export const usernameSchema = yup
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(100, 'Username must not exceed 100 characters')
    .matches(
        /^[a-zA-Z0-9_.-]+$/,
        'Username can only contain letters, numbers, dots, hyphens, and underscores'
    );

// Login validation schema (supports username OR email)
export const loginSchema = yup.object().shape({
    usernameOrEmail: yup
        .string()
        .required('Username or email is required')
        .max(255, 'Input must not exceed 255 characters'),
    password: yup.string().required('Password is required'),
    role: yup
        .string()
        .oneOf(['patient', 'therapist', 'admin'], 'Please select a valid role')
        .required('Please select your role'),
});

// Registration validation schema
export const registerSchema = yup.object().shape({
    full_name: yup
        .string()
        .required('Full name is required')
        .min(2, 'Full name must be at least 2 characters')
        .max(100, 'Full name must not exceed 100 characters')
        .matches(
            /^[a-zA-Z\s-']+$/,
            'Full name can only contain letters, spaces, hyphens, and apostrophes'
        ),
    username: yup
        .string()
        .required('Username is required')
        .min(3, 'Username must be at least 3 characters')
        .max(100, 'Username must not exceed 100 characters')
        .matches(
            /^[a-zA-Z0-9_.-]+$/,
            'Username can only contain letters, numbers, dots, hyphens, and underscores'
        ),
    email: yup
        .string()
        .required('Email is required')
        .email('Please enter a valid email address')
        .max(255, 'Email must not exceed 255 characters'),
    password: passwordSchema,
    confirmPassword: yup
        .string()
        .required('Please confirm your password')
        .oneOf([yup.ref('password'), null], 'Passwords must match'),
    role: yup
        .string()
        .oneOf(['patient', 'therapist'], 'Please select a valid role')
        .required('Please select your role'),
});

// Password strength calculator
export const calculatePasswordStrength = (password) => {
    if (!password) return { strength: 0, label: '', color: '' };

    let strength = 0;

    // Length check
    if (password.length >= 8) strength += 25;
    if (password.length >= 12) strength += 15;

    // Character variety checks
    if (/[a-z]/.test(password)) strength += 15;
    if (/[A-Z]/.test(password)) strength += 15;
    if (/\d/.test(password)) strength += 15;
    if (/[@$!%*?&]/.test(password)) strength += 15;

    // Determine label and color
    let label = '';
    let color = '';

    if (strength < 40) {
        label = 'Weak';
        color = 'danger';
    } else if (strength < 70) {
        label = 'Medium';
        color = 'warning';
    } else {
        label = 'Strong';
        color = 'success';
    }

    return { strength, label, color };
};

// Email normalization
export const normalizeEmail = (email) => {
    return email.toLowerCase().trim();
};

// Full name formatting
export const formatFullName = (name) => {
    return name
        .trim()
        .replace(/\s+/g, ' ') // Replace multiple spaces with single space
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
};
