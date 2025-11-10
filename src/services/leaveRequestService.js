import api from '../utils/api';

export const leaveRequestService = {
  create: async (data, proofFile = null) => {
    const formData = new FormData();
    Object.keys(data).forEach((key) => {
      formData.append(key, data[key]);
    });
    if (proofFile) {
      formData.append('proof', proofFile);
    }

    const response = await api.post('/leave-requests/createLeaveRequest', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getMyRequests: async () => {
    const response = await api.get('/leave-requests/myLeaveRequests');
    return response.data;
  },

  getAll: async () => {
    const response = await api.get('/leave-requests/displayLeaveRequests');
    return response.data;
  },

  getPending: async () => {
    const response = await api.get('/leave-requests/pendingLeaveRequests');
    return response.data;
  },

  updateStatus: async (leave_id, isGranted) => {
    const response = await api.put('/leave-requests/updateLeaveRequest', {
      leave_id,
      isGranted,
    });
    return response.data;
  },

  getByStudent: async (studAssi_id) => {
    const response = await api.get(`/leave-requests/student/${studAssi_id}`);
    return response.data;
  },

  uploadProof: async (leave_id, proofFile) => {
    const formData = new FormData();
    formData.append('proof', proofFile);

    const response = await api.put(`/leave-requests/uploadProof/${leave_id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  downloadProof: async (leave_id) => {
    const response = await api.get(`/leave-requests/proof/${leave_id}`, {
      responseType: 'blob',
    });
    
    // Create blob URL and trigger download
    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    
    // Get filename from response headers or use default
    const contentDisposition = response.headers['content-disposition'];
    let filename = `proof_${leave_id}`;
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename="(.+)"/);
      if (filenameMatch) {
        filename = filenameMatch[1];
      }
    }
    
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

