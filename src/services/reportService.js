import api from '../utils/api';

export const reportService = {
  reportDisruption: async (data) => {
    const response = await api.post('/report-disruption/report', data);
    return response.data;
  },

  getAllDisruptions: async () => {
    const response = await api.get('/report-disruption');
    return response.data;
  },

  getStudentReportedClosures: async () => {
    const response = await api.get('/report-disruption/student-reported');
    return response.data;
  },

  getAdminLoggedClosures: async () => {
    const response = await api.get('/report-disruption/admin-logged');
    return response.data;
  },

  getMonthlyReport: async (location_id, month, year) => {
    const response = await api.get('/monthly-reports/generate', {
      params: { location_id, month, year },
    });
    return response.data;
  },
};

