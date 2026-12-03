import api from "./api";

export const suggestReports = async (payload, signal) => {
  const { data } = await api.post("/api/reports/suggest", payload, { signal });
  return data;
};

export const supportReport = async (reportId, payload) => {
  const { data } = await api.post(`/api/reports/${reportId}/support`, payload);
  return data;
};

export const stopSupportingReport = async (reportId) => {
  const { data } = await api.delete(`/api/reports/${reportId}/support`);
  return data;
};

export const updateSupport = async (reportId, payload) => {
  const { data } = await api.put(`/api/reports/${reportId}/support`, payload);
  return data;
};
