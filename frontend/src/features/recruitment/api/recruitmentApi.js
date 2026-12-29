import apiClient from "../../../api/client";

export const recruitmentApi = {
  // Job Openings
  getJobOpenings: (params) => apiClient.get("/api/recruitment/job-openings", { params }),
  getJobOpening: (id) => apiClient.get(`/api/recruitment/job-openings/${id}`),
  createJobOpening: (data) => apiClient.post("/api/recruitment/job-openings", data),
  updateJobOpening: (id, data) => apiClient.patch(`/api/recruitment/job-openings/${id}`, data),
  updateJobOpeningStatus: (id, status) => apiClient.patch(`/api/recruitment/job-openings/${id}/status`, { status }),
  deleteJobOpening: (id) => apiClient.delete(`/api/recruitment/job-openings/${id}`),

  // Candidates
  getCandidates: (params) => apiClient.get("/api/recruitment/candidates", { params }),
  getCandidate: (id) => apiClient.get(`/api/recruitment/candidates/${id}`),
  createCandidate: (data) => apiClient.post("/api/recruitment/candidates", data),
  updateCandidate: (id, data) => apiClient.patch(`/api/recruitment/candidates/${id}`, data),
  updateCandidateStatus: (id, status) => apiClient.patch(`/api/recruitment/candidates/${id}/status`, { status }),
  deleteCandidate: (id) => apiClient.delete(`/api/recruitment/candidates/${id}`),
  uploadResume: (id, formData) => apiClient.post(`/api/recruitment/candidates/${id}/resume`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  getResume: (id) => apiClient.get(`/api/recruitment/candidates/${id}/resume`),

  // Applications
  getApplications: (params) => apiClient.get("/api/recruitment/applications", { params }),
  getApplication: (id) => apiClient.get(`/api/recruitment/applications/${id}`),
  createApplication: (data) => apiClient.post("/api/recruitment/applications", data),
  updateApplicationStatus: (id, status) => apiClient.patch(`/api/recruitment/applications/${id}/status`, { status }),

  // Interviews
  getInterviews: (params) => apiClient.get("/api/recruitment/interviews", { params }),
  getInterview: (id) => apiClient.get(`/api/recruitment/interviews/${id}`),
  createInterview: (data) => apiClient.post("/api/recruitment/interviews", data),
  updateInterviewStatus: (id, status) => apiClient.patch(`/api/recruitment/interviews/${id}/status`, { status }),
};
