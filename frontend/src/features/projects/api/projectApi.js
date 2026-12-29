import apiClient from "../../../api/client";

export const projectApi = {
  getAll: (params = {}) => apiClient.get("/api/projects", { params }),
  getById: (id) => apiClient.get(`/api/projects/${id}`),
  create: (data) => apiClient.post("/api/projects", data),
  update: (id, data) => apiClient.patch(`/api/projects/${id}`, data),
  updateStatus: (id, status) => apiClient.patch(`/api/projects/${id}/status`, { status }),
  remove: (id) => apiClient.delete(`/api/projects/${id}`),
  getTasks: (id) => apiClient.get(`/api/projects/${id}/tasks`),
  getTeam: (id) => apiClient.get(`/api/projects/${id}/team`),
  addTeamMember: (id, employeeId) => apiClient.post(`/api/projects/${id}/team`, { employeeId }),
  getMilestones: (id) => apiClient.get(`/api/projects/${id}/milestones`),
  createMilestone: (id, data) => apiClient.post(`/api/projects/${id}/milestones`, data),
};
