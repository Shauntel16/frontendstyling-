import api from '../utils/api';

export const locationService = {
  getAll: async () => {
    const response = await api.get('/location');
    return response.data;
  },
};

