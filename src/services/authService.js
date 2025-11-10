import api from '../utils/api';

export const authService = {
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      return response.data;
    } catch (error) {
      console.error('Login API error:', error);
      throw error;
    }
  },

  logout: async () => {
    // Clear storage immediately - don't wait for API
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Try to call logout API in background (don't wait for it)
    api.post('/auth/logout').catch(() => {
      // Ignore errors - we've already cleared storage
    });
  },

  verify: async () => {
    const response = await api.get('/auth/verify');
    return response.data;
  },

  updatePassword: async (currentPassword, newPassword) => {
    const response = await api.put('/auth/update-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },
};

