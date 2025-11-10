import api from '../utils/api';

export const studentAssistantService = {
  getAll: async () => {
    const response = await api.get('/student-assistants/displayAllStudentAssistants');
    return response.data;
  },

  create: async (studentData) => {
    const response = await api.post('/student-assistants/addStudentAssistant', studentData);
    return response.data;
  },

  remove: async (email) => {
    const response = await api.delete('/student-assistants/removeStudentAssitantByEmail', {
      data: { email },
    });
    return response.data;
  },

  hardDelete: async (email) => {
    const response = await api.delete('/student-assistants/hardDeleteStudentAssistant', {
      data: { email },
    });
    return response.data;
  },

  uploadTimetable: async (file) => {
    const formData = new FormData();
    formData.append('timetable', file);

    const response = await api.put('/student-assistants/uploadTimetable', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getMyShifts: async () => {
    const response = await api.get('/student-assistants/myShifts');
    return response.data;
  },

  getStudentsInMyLocation: async () => {
    const response = await api.get('/student-assistants/studentsInMyLocation');
    return response.data;
  },

  getByEmail: async (email) => {
    const response = await api.get(`/student-assistants/by-email/${email}`);
    return response.data;
  },

  getMyProfile: async () => {
    const response = await api.get('/student-assistants/me');
    return response.data;
  },
};

