import api from '../utils/api';

export const shiftExchangeService = {
  request: async (data) => {
    const response = await api.post('/shift-exchanges', data);
    return response.data;
  },

  getMyExchanges: async () => {
    const response = await api.get('/shift-exchanges/my-exchanges');
    return response.data;
  },

  getPending: async () => {
    const response = await api.get('/shift-exchanges/pending');
    return response.data;
  },

  respond: async (exchange_id, status, return_shift_id = null) => {
    const body = { status };
    if (return_shift_id) {
      body.return_shift_id = return_shift_id;
    }
    const response = await api.put(`/shift-exchanges/${exchange_id}/respond`, body);
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/shift-exchanges/all');
    return response.data;
  },
};

