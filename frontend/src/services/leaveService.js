import api from './api';

const cleanParams = (params = {}) => {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );
};

export const applyLeaveRequest = async (payload) => {
  const response = await api.post('/leaves', payload);
  return response.data;
};

export const getLeavesRequest = async (params = {}) => {
  const response = await api.get('/leaves', {
    params: cleanParams(params),
  });
  return response.data;
};

export const getLeaveByIdRequest = async (id) => {
  const response = await api.get(`/leaves/${id}`);
  return response.data;
};

export const updateLeaveRequest = async (id, payload) => {
  const response = await api.put(`/leaves/${id}`, payload);
  return response.data;
};

export const approveLeaveRequest = async (id, payload = {}) => {
  const response = await api.patch(`/leaves/${id}/approve`, payload);
  return response.data;
};

export const rejectLeaveRequest = async (id, payload) => {
  const response = await api.patch(`/leaves/${id}/reject`, payload);
  return response.data;
};

export const cancelLeaveRequest = async (id) => {
  const response = await api.patch(`/leaves/${id}/cancel`);
  return response.data;
};
