import api from './api';

export const getDepartmentsRequest = async (activeOnly = false) => {
  const response = await api.get('/departments', {
    params: activeOnly ? { activeOnly: true } : undefined,
  });
  return response.data;
};

export const getDepartmentByIdRequest = async (id) => {
  const response = await api.get(`/departments/${id}`);
  return response.data;
};

export const createDepartmentRequest = async (payload) => {
  const response = await api.post('/departments', payload);
  return response.data;
};

export const updateDepartmentRequest = async (id, payload) => {
  const response = await api.put(`/departments/${id}`, payload);
  return response.data;
};

export const toggleDepartmentStatusRequest = async (id, isActive) => {
  const response = await api.patch(`/departments/${id}/status`, { isActive });
  return response.data;
};
