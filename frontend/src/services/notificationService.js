import api from './api';

export const getNotificationsRequest = async (params = {}) => {
  const response = await api.get('/notifications', { params });
  return response.data;
};

export const markNotificationReadRequest = async (id) => {
  const response = await api.patch(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsReadRequest = async () => {
  const response = await api.patch('/notifications/read-all');
  return response.data;
};
