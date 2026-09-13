const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export const getToken = () => localStorage.getItem('nyayasanhita_token');

const request = async (path, options = {}) => {
  const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers };
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong.');
    error.status = response.status;
    throw error;
  }

  return data;
};

export const api = {
  login: (credentials) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (details) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(details) }),
  myCases: () => request('/api/cases/my-cases'),
  assignedCases: () => request('/api/cases/assigned'),
  allCases: () => request('/api/cases/all'),
  createCase: (details) => request('/api/cases', { method: 'POST', body: JSON.stringify(details) }),
  getCase: (caseId) => request(`/api/cases/${caseId}`),
  updateCase: (caseId, details) => request(`/api/cases/${caseId}`, { method: 'PUT', body: JSON.stringify(details) }),
  deleteCase: (caseId) => request(`/api/cases/${caseId}`, { method: 'DELETE' }),
  updateCaseStatus: (caseId, details) => request(`/api/cases/${caseId}/status`, { method: 'PUT', body: JSON.stringify(details) }),
  caseStatusHistory: (caseId) => request(`/api/cases/${caseId}/history`),
  availableProfessionals: () => request('/api/cases/professionals'),
  assignCase: (caseId, details) => request(`/api/cases/${caseId}/assign`, { method: 'PUT', body: JSON.stringify(details) }),
  pendingVerifications: () => request('/api/verification/pending'),
  approveVerification: (id, remarks) => request(`/api/verification/${id}/approve`, { method: 'PUT', body: JSON.stringify({ remarks }) }),
  rejectVerification: (id, rejectionReason, remarks) => request(`/api/verification/${id}/reject`, { method: 'PUT', body: JSON.stringify({ rejectionReason, remarks }) }),
  notifications: () => request('/api/notifications'),
  unreadNotifications: () => request('/api/notifications/unread'),
  readNotification: (id) => request(`/api/notifications/${id}/read`, { method: 'PUT' }),
  readAllNotifications: () => request('/api/notifications/read-all', { method: 'PUT' }),
  messages: (caseId) => request(`/api/messages/cases/${caseId}`),
  sendMessage: (caseId, details) => request(`/api/messages/cases/${caseId}`, { method: 'POST', body: JSON.stringify(details) }),
  whatsappContacts: (caseId) => request(`/api/messages/cases/${caseId}/whatsapp-contacts`),
  myVerificationStatus: () => request('/api/verification/my-status'),
  submitVerification: (details) => request('/api/verification/submit', { method: 'POST', body: JSON.stringify(details) }),
};
