import api from '../utils/api';

export const shiftService = {
  create: async (shiftData) => {
    const response = await api.post('/shifts', shiftData);
    return response.data;
  },

  update: async (shift_id, shiftData) => {
    const response = await api.put(`/shifts/${shift_id}`, shiftData);
    return response.data;
  },

  delete: async (shift_id) => {
    const response = await api.delete(`/shifts/${shift_id}`);
    return response.data;
  },

  getById: async (shift_id) => {
    const response = await api.get(`/shifts/${shift_id}`);
    return response.data;
  },
};

