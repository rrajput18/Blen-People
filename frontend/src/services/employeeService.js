import api from './api';

const cleanParams = (params = {}) => {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );
};

export const getEmployeesRequest = async (params = {}) => {
  const response = await api.get('/employees', {
    params: cleanParams(params),
  });
  return response.data;
};

export const getEmployeeByIdRequest = async (id) => {
  const response = await api.get(`/employees/${id}`);
  return response.data;
};

export const createEmployeeRequest = async (payload) => {
  const response = await api.post('/employees', payload);
  return response.data;
};

export const updateEmployeeRequest = async (id, payload) => {
  const response = await api.put(`/employees/${id}`, payload);
  return response.data;
};

export const updateEmployeeStatusRequest = async (id, status) => {
  const response = await api.patch(`/employees/${id}/status`, { status });
  return response.data;
};
