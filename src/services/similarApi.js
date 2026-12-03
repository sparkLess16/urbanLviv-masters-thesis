import api from './api';

export const fetchRelatedReports = async (reportId, { limit = 5 } = {}) => {
  const { data } = await api.get(`/api/reports/${reportId}/related`, {
    params: { limit },
  });
  return data.items;
};

export const searchReports = async (text, { lat, lng, limit = 5 } = {}) => {
  const { data } = await api.get('/api/reports/search', {
    params: { q: text, lat, lng, limit },
  });
  return data.items;
};
