import api from './api';

export const getLeaveTypesRequest = async (activeOnly = false) => {
  const response = await api.get('/leave-types', {
    params: activeOnly ? { activeOnly: true } : undefined,
  });
  return response.data;
};

export const createLeaveTypeRequest = async (payload) => {
  const response = await api.post('/leave-types', payload);
  return response.data;
};

export const updateLeaveTypeRequest = async (id, payload) => {
  const response = await api.put(`/leave-types/${id}`, payload);
  return response.data;
};

export const toggleLeaveTypeStatusRequest = async (id, isActive) => {
  const response = await api.patch(`/leave-types/${id}/status`, { isActive });
  return response.data;
};
