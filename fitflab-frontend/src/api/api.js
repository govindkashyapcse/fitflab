import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('ff_token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('ff_token');
      localStorage.removeItem('ff_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const loginUser    = (d) => api.post('/auth/login', d);
export const loginAdmin   = (d) => api.post('/auth/admin/login', d);
export const registerAthlete = (d) => api.post('/auth/register/athlete', d);
export const registerCoach   = (d) => api.post('/auth/register/coach', d);
export const getMe        = ()  => api.get('/auth/me');

// Admin
export const getCoaches   = (s) => api.get(`/admin/coaches${s ? `?status=${s}` : ''}`);
export const approveCoach = (id) => api.patch(`/admin/coaches/${id}/approve`);
export const revokeCoach  = (id) => api.patch(`/admin/coaches/${id}/revoke`);
export const getUsers     = ()  => api.get('/admin/users');
export const deleteUser   = (id) => api.delete(`/admin/users/${id}`);

// Users
export const getProfile     = ()  => api.get('/users/profile');
export const updateProfile  = (d) => api.patch('/users/profile', d);
export const updateMe       = (d) => api.patch('/users/me', d);
export const changePassword = (d) => api.patch('/users/change-password', d);

// Workouts
export const getWorkouts    = ()   => api.get('/workouts');
export const getWorkout     = (id) => api.get(`/workouts/${id}`);
export const createWorkout  = (d)  => api.post('/workouts', d);
export const updateWorkout  = (id,d) => api.patch(`/workouts/${id}`, d);
export const deleteWorkout  = (id)   => api.delete(`/workouts/${id}`);

// Sessions
export const getSessions    = ()   => api.get('/workout-sessions');
export const getSession     = (id) => api.get(`/workout-sessions/${id}`);
export const createSession  = (d)  => api.post('/workout-sessions', d);
export const updateSession  = (id,d) => api.patch(`/workout-sessions/${id}`, d);
export const deleteSession  = (id)   => api.delete(`/workout-sessions/${id}`);

// Workout Logs
export const getWorkoutLogs  = (p) => api.get(`/workout-logs${p || ''}`);
export const createWorkoutLog = (d) => api.post('/workout-logs', d);
export const deleteWorkoutLog = (id) => api.delete(`/workout-logs/${id}`);

// Nutrition
export const getFoods   = (s) => api.get(`/nutrition/foods${s ? `?search=${s}` : ''}`);
export const getFood    = (id) => api.get(`/nutrition/foods/${id}`);
export const createFood = (d)  => api.post('/nutrition/foods', d);
export const updateFood = (id,d) => api.patch(`/nutrition/foods/${id}`, d);
export const deleteFood = (id)   => api.delete(`/nutrition/foods/${id}`);
export const getNutritionGoal = () => api.get('/nutrition/goal');
export const setNutritionGoal = (d) => api.post('/nutrition/goal', d);

// Food Logs
export const getFoodLogs  = (p) => api.get(`/food-logs${p || ''}`);
export const createFoodLog = (d) => api.post('/food-logs', d);
export const deleteFoodLog = (id) => api.delete(`/food-logs/${id}`);

// Awareness
export const getAwareness    = ()   => api.get('/awareness');
export const getAwarenessOne = (id) => api.get(`/awareness/${id}`);
export const createAwareness = (d)  => api.post('/awareness', d);
export const updateAwareness = (id,d) => api.patch(`/awareness/${id}`, d);
export const deleteAwareness = (id)   => api.delete(`/awareness/${id}`);

// Upload
export const getPresignedUrl = (d) => api.post('/upload/get-presigned-url', d);

export default api;
