import api from './api';

export const loginRequest = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  return response.data;
};

export const logoutRequest = async () => {
  const response = await api.post('/auth/logout');
  return response.data;
};

export const getMeRequest = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const updateProfileRequest = async (payload) => {
  const response = await api.patch('/auth/profile', payload);
  return response.data;
};

export const changePasswordRequest = async (payload) => {
  const response = await api.patch('/auth/change-password', payload);
  return response.data;
};

export const getSystemSettingsRequest = async () => {
  const response = await api.get('/auth/system-settings');
  return response.data;
};
