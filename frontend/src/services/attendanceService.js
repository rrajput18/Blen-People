import api from './api';

const cleanParams = (params = {}) => {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  );
};

export const checkInRequest = async (payload = {}) => {
  const response = await api.post('/attendance/check-in', payload);
  return response.data;
};

export const checkOutRequest = async (payload = {}) => {
  const response = await api.post('/attendance/check-out', payload);
  return response.data;
};

export const getMyTodayAttendanceRequest = async () => {
  const response = await api.get('/attendance/my/today');
  return response.data;
};

export const getMyAttendanceRequest = async (params = {}) => {
  const response = await api.get('/attendance/my', {
    params: cleanParams(params),
  });
  return response.data;
};

export const getAllAttendanceRequest = async (params = {}) => {
  const response = await api.get('/attendance', {
    params: cleanParams(params),
  });
  return response.data;
};
