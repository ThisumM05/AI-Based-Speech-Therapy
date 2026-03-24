import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api/v1';

// Create axios instance
const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor - Add JWT token to all requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('accessToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - Handle token expiration
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Token expired or invalid
            localStorage.removeItem('accessToken');
            localStorage.removeItem('user');

            // Only redirect if not already on login page
            if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

// Authentication API
export const authAPI = {
    login: async (usernameOrEmail, password, role) => {
        const response = await api.post('/auth/login', { usernameOrEmail, password, role });
        return response.data;
    },

    facialLogin: async (facialImage, role) => {
        const response = await api.post('/auth/facial-login', { facialImage, role });
        return response.data;
    },

    register: async (userData) => {
        const response = await api.post('/auth/register', userData);
        return response.data;
    },

    getProfile: async () => {
        const response = await api.get('/auth/profile');
        return response.data;
    },

    updateProfile: async (data) => {
        const response = await api.put('/auth/profile', data);
        return response.data;
    },

    changePassword: async (passwords) => {
        const response = await api.put('/auth/password', passwords);
        return response.data;
    },

    verifyToken: async () => {
        const response = await api.get('/auth/verify');
        return response.data;
    },

    logout: async () => {
        const response = await api.post('/auth/logout');
        return response.data;
    },
};

// Patient API
export const patientAPI = {
    getProfile: async () => {
        const response = await api.get('/patient/profile');
        return response.data;
    },

    getSessions: async () => {
        const response = await api.get('/patient/sessions');
        return response.data;
    },

    getSessionDetails: async (sessionId) => {
        const response = await api.get(`/patient/sessions/${sessionId}`);
        return response.data;
    },

    getBiometricData: async () => {
        const response = await api.get('/patient/biometric-data');
        return response.data;
    },

    uploadBiometricData: async (formData) => {
        const response = await api.post('/biometric/enroll', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    getTherapySessions: async () => {
        const response = await api.get('/patient/therapy-sessions');
        return response.data;
    },

    getMessages: async () => {
        const response = await api.get('/patient/messages');
        return response.data;
    },
};

// Therapist API
export const therapistAPI = {
    getPatients: async () => {
        const response = await api.get('/therapist/patients');
        return response.data;
    },

    // Fallback: Get all patients if therapist routes fail (for simplified schema)
    getAllPatients: async () => {
        try {
            const response = await api.get('/therapist/patients');
            return response.data;
        } catch (error) {
            // Fallback: Therapist can see all users with patient role
            console.warn('Using admin endpoint as fallback for patients');
            const response = await api.get('/admin/users?limit=100');
            const users = response.data?.data?.users || [];
            const patients = users.filter(u => u.role === 'patient');
            return {
                message: 'Patients retrieved',
                data: { patients, pagination: { total: patients.length } }
            };
        }
    },

    getPatientDetails: async (patientId) => {
        const response = await api.get(`/therapist/patients/${patientId}`);
        return response.data;
    },

    createSession: async (sessionData) => {
        const response = await api.post('/therapist/sessions', sessionData);
        return response.data;
    },

    getSessions: async () => {
        const response = await api.get('/therapist/sessions');
        return response.data;
    },

    updateSession: async (sessionId, data) => {
        const response = await api.put(`/therapist/sessions/${sessionId}`, data);
        return response.data;
    },

    getBiometricVoice: async (userId) => {
        const response = await api.get(`/therapist/biometric/${userId}/voice`, { responseType: 'blob' });
        return response.data; // Blob
    },

    getBiometricVideo: async (userId) => {
        const response = await api.get(`/therapist/biometric/${userId}/video`, { responseType: 'blob' });
        return response.data; // Blob
    },
    getPendingApprovals: async () => {
        const response = await api.get('/therapist/biometric/pending-approvals');
        return response.data;
    },

    updateApproval: async (userId, action, reason = '') => {
        const response = await api.put(`/therapist/biometric/${userId}/approval`, { action, reason });
        return response.data;
    },

    processRecording: async (userId, targetPhrase = '') => {
        const response = await api.post(`/therapist/biometric/${userId}/process`, { target_phrase: targetPhrase });
        return response.data;
    },

    // ── Exercise Library ──
    getExercises: async (queryString = '') => {
        const response = await api.get(`/therapist/exercises${queryString ? '?' + queryString : ''}`);
        return response.data;
    },
    createExercise: async (data) => {
        const response = await api.post('/therapist/exercises', data);
        return response.data;
    },
    updateExercise: async (id, data) => {
        const response = await api.put(`/therapist/exercises/${id}`, data);
        return response.data;
    },
    deleteExercise: async (id) => {
        const response = await api.delete(`/therapist/exercises/${id}`);
        return response.data;
    },
    assignExercise: async (id, payload) => {
        const response = await api.post(`/therapist/exercises/${id}/assign`, payload);
        return response.data;
    },

    // ── Messages ──
    getConversations: async () => {
        const response = await api.get('/therapist/messages/conversations');
        return response.data;
    },
    getThread: async (patientId) => {
        const response = await api.get(`/therapist/messages/${patientId}`);
        return response.data;
    },
    sendMessage: async (patientId, payload) => {
        const response = await api.post(`/therapist/messages/${patientId}`, payload);
        return response.data;
    },
    getPatientAISessions: async (patientId) => {
        const response = await api.get(`/therapist/messages/patient/${patientId}/ai-sessions`);
        return response.data;
    },
};

// Admin API
export const adminAPI = {
    getUsers: async (page = 1, limit = 10) => {
        const response = await api.get(`/admin/users?page=${page}&limit=${limit}`);
        return response.data;
    },

    createUser: async (userData) => {
        const response = await api.post('/admin/users', userData);
        return response.data;
    },

    updateUser: async (userId, userData) => {
        const response = await api.put(`/admin/users/${userId}`, userData);
        return response.data;
    },

    getUserDetails: async (userId) => {
        const response = await api.get(`/admin/users/${userId}`);
        return response.data;
    },

    updateUserStatus: async (userId, isActive) => {
        const response = await api.put(`/admin/users/${userId}/status`, { is_active: isActive });
        return response.data;
    },

    deleteUser: async (userId) => {
        const response = await api.delete(`/admin/users/${userId}`);
        return response.data;
    },

    getStats: async () => {
        const response = await api.get('/admin/stats');
        return response.data;
    },

    getAuditLogs: async (params = {}) => {
        const response = await api.get('/admin/audit-logs', { params });
        return response.data;
    },

    getSecurityStatus: async () => {
        const response = await api.get('/admin/security-status');
        return response.data;
    },

    // Patient-Therapist Assignment APIs
    getAssignments: async () => {
        const response = await api.get('/admin/assignments');
        return response.data;
    },

    assignTherapists: async (patientId, therapistIds) => {
        const response = await api.post('/admin/assign-therapists', {
            patient_id: patientId,
            therapist_ids: therapistIds
        });
        return response.data;
    },

    removeAssignment: async (patientId, therapistId) => {
        const response = await api.delete(`/admin/assignments/${patientId}/${therapistId}`);
        return response.data;
    },

    getSecurityReport: async () => {
        const response = await api.get('/admin/security-report');
        return response.data;
    },

    createBackup: async (savePath) => {
        const response = await api.post('/admin/backup', { savePath });
        return response.data;
    },

    unlockUser: async (userId) => {
        const response = await api.post(`/admin/users/${userId}/unlock`);
        return response.data;
    },

    getLockoutSettings: async () => {
        const response = await api.get('/admin/settings/lockout');
        return response.data;
    },

    updateLockoutSettings: async (settings) => {
        const response = await api.put('/admin/settings/lockout', settings);
        return response.data;
    },
};

// AI Processing API
export const aiAPI = {
    analyzeVoice: async (formData) => {
        const response = await api.post('/ai/analyze/voice', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    analyzeFacial: async (formData) => {
        const response = await api.post('/ai/analyze/facial', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    analyzeVideo: async (formData) => {
        const response = await api.post('/ai/analyze/video', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    getResults: async (analysisId) => {
        const response = await api.get(`/ai/results/${analysisId}`);
        return response.data;
    },

    getSessionResults: async (sessionId) => {
        const response = await api.get(`/ai/results/session/${sessionId}`);
        return response.data;
    },

    submitFeedback: async (resultId, feedback) => {
        const response = await api.post(`/ai/feedback/${resultId}`, feedback);
        return response.data;
    },
};

// Biometric API
export const biometricAPI = {
    upload: async (formData) => {
        const response = await api.post('/biometric/upload', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },

    download: async (id) => {
        const response = await api.get(`/biometric/${id}/download`, {
            responseType: 'blob',
        });
        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(`/biometric/${id}`);
        return response.data;
    },

    getStats: async () => {
        const response = await api.get('/biometric/storage/stats');
        return response.data;
    },
};

export default api;
