import api from './api';

export const getDepartmentsRequest = async (activeOnly = false) => {
  const response = await api.get('/departments', {
    params: activeOnly ? { activeOnly: true } : undefined,
  });
  return response.data;
};
