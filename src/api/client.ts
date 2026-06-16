import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (username: string, email: string, password: string) =>
    api.post('/auth/register', { username, email, password }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
};

export const surveyAPI = {
  createSurvey: (title: string, description: string) =>
    api.post('/surveys', { title, description }),
  getSurveys: () =>
    api.get('/surveys'),
  getSurvey: (surveyId: string) =>
    api.get(`/surveys/${surveyId}`),
  updateSurvey: (surveyId: string, data: any) =>
    api.put(`/surveys/${surveyId}`, data),
  publishSurvey: (surveyId: string) =>
    api.post(`/surveys/${surveyId}/publish`),
  deleteSurvey: (surveyId: string) =>
    api.delete(`/surveys/${surveyId}`),
};

export const questionAPI = {
  addQuestion: (surveyId: string, data: any) =>
    api.post(`/surveys/${surveyId}/questions`, data),
  updateQuestion: (questionId: string, data: any) =>
    api.put(`/questions/${questionId}`, data),
  deleteQuestion: (questionId: string) =>
    api.delete(`/questions/${questionId}`),
};

export const responseAPI = {
  getResponses: (surveyId: string) =>
    api.get(`/surveys/${surveyId}/responses`),
  getAnalytics: (surveyId: string) =>
    api.get(`/surveys/${surveyId}/analytics`),
};

export const inviteAPI = {
  createInvite: (surveyId: string, data: any) =>
    api.post(`/surveys/${surveyId}/invites`, data),
};

export const userAPI = {
  // Mobile users management
  getUsers: () =>
    api.get('/mobile/users'),
  createUser: (data: { name: string; email: string; password: string; phone?: string; organization?: string }) =>
    api.post('/mobile/users', data),
  updateUser: (userId: string, data: { name?: string; email?: string; password?: string; phone?: string; organization?: string }) =>
    api.put(`/mobile/users/${userId}`, data),
  deleteUser: (userId: string) =>
    api.delete(`/mobile/users/${userId}`),
};

export default api;
