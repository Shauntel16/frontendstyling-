import api from '../utils/api';

export const attendanceService = {
  clockIn: async (location_id, shift_id, latitude = null, longitude = null) => {
    const response = await api.post('/attendances/clock-in', {
      location_id,
      shift_id,
      latitude,
      longitude,
    });
    return response.data;
  },

  clockOut: async (shift_id, latitude = null, longitude = null) => {
    const response = await api.post('/attendances/clock-out', {
      shift_id,
      latitude,
      longitude,
    });
    return response.data;
  },

  getMyAttendance: async () => {
    const response = await api.get('/attendances/my-attendance');
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/attendances');
    return response.data;
  },

  getMonthlyHours: async (studAssi_id, month, year) => {
    const response = await api.get(`/attendances/monthly-hours/${studAssi_id}`, {
      params: { month, year },
    });
    return response.data;
  },
};

