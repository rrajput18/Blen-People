import api from './api';

export const getEmployeeDashboardRequest = async () => {
  const response = await api.get('/dashboard/employee');
  return response.data;
};

export const getManagerDashboardRequest = async () => {
  const response = await api.get('/dashboard/manager');
  return response.data;
};

export const getAdminDashboardRequest = async () => {
  const response = await api.get('/dashboard/admin');
  return response.data;
};
