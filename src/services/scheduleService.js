import api from '../utils/api';

export const scheduleService = {
  getAll: async (location_id = null) => {
    const params = location_id ? { location_id } : {};
    const response = await api.get('/schedules', { params });
    return response.data;
  },

  getMySchedule: async (month, year) => {
    const response = await api.get('/schedules/my-schedule', {
      params: { month, year },
    });
    return response.data;
  },

  getByStudent: async (studAssi_id, month, year) => {
    const response = await api.get(`/schedules/student/${studAssi_id}`, {
      params: { month, year },
    });
    return response.data;
  },

  generate: async (studAssi_id, month, year, location_id) => {
    const response = await api.post('/schedules/generate', {
      studAssi_id,
      month,
      year,
      location_id,
    });
    return response.data;
  },
};

