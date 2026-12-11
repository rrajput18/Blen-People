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

export const getManagerAttendanceReportRequest = async (params = {}) => {
  const response = await api.get('/attendance/report', {
    params: cleanParams(params),
  });
  return response.data;
};

export const exportManagerAttendanceExcelRequest = async (params = {}) => {
  try {
    const response = await api.get('/attendance/export', {
      params: cleanParams(params),
      responseType: 'blob',
      timeout: 60000,
    });

    const disposition = response.headers?.['content-disposition'] || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename = match?.[1] || 'BLEN_Attendance_Report.xlsx';

    return {
      blob: response.data,
      filename,
    };
  } catch (err) {
    if (err.errors === null && err.status >= 400 && err.message) {
      throw err;
    }
    throw err;
  }
};
