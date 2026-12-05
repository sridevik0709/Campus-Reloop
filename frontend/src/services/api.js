const API_BASE = '/api';

export class ApiError extends Error {
  constructor(message, status, errorCode, details) {
    super(message);
    this.status = status;
    this.errorCode = errorCode;
    this.details = details;
  }
}

function getToken() {
  return localStorage.getItem('campus_reloop_token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}`,
      response.status,
      data?.errorCode || 'REQUEST_FAILED',
      data?.details || null
    );
  }
  return data;
}

async function uploadFormData(path, formData) {
  const token = getToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: formData
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }
  if (!response.ok) {
    throw new ApiError(
      data?.message || `Upload failed with status ${response.status}`,
      response.status,
      data?.errorCode || 'UPLOAD_FAILED',
      data?.details || null
    );
  }
  return data;
}

async function fetchBlob(path) {
  const token = getToken();
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    const text = await response.text();
    let msg = `Request failed with status ${response.status}`;
    try {
      const parsed = text ? JSON.parse(text) : null;
      if (parsed?.message) msg = parsed.message;
    } catch {
      if (text) msg = text;
    }
    throw new ApiError(msg, response.status, 'FILE_ACCESS_ERROR', null);
  }
  return response.blob();
}

export const api = {
  // Auth & College Departments
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),
  updateProfile: (payload) =>
    request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  updatePreferences: (payload) =>
    request('/auth/preferences', { method: 'PATCH', body: JSON.stringify(payload) }),
  getDepartments: (includeInactive = false) =>
    request(`/departments${includeInactive ? '?includeInactive=true' : ''}`),
  getDepartmentHierarchy: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/departments/hierarchy${qs ? `?${qs}` : ''}`);
  },
  addDepartment: (payload) =>
    request('/departments', { method: 'POST', body: JSON.stringify(payload) }),
  toggleDepartmentStatus: (code, active) =>
    request(`/departments/${encodeURIComponent(code)}/status`, { method: 'PATCH', body: JSON.stringify({ active }) }),
  updateDepartmentVisibility: (code, payload) =>
    request(`/departments/${encodeURIComponent(code)}/visibility`, { method: 'PATCH', body: JSON.stringify(payload) }),
  removeDepartment: (code) =>
    request(`/departments/${encodeURIComponent(code)}`, { method: 'DELETE' }),

  // Items
  listItems: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/items${qs ? `?${qs}` : ''}`);
  },
  getItem: (id) => request(`/items/${id}`),
  createItem: (payload) => request('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id, payload) => request(`/items/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),
  markAsSold: (id) => request(`/items/${id}/mark-sold`, { method: 'PATCH' }),
  buyItem: (id) => request(`/items/${id}/buy`, { method: 'POST' }),
  negotiateItem: (id, offeredPrice) =>
    request(`/items/${id}/negotiate`, { method: 'POST', body: JSON.stringify({ offeredPrice }) }),
  parsePipeLine: (rawLine) =>
    request('/items/parse', { method: 'POST', body: JSON.stringify({ rawLine }) }),
  getShelfMatrix: () => request('/items/shelf-matrix'),
  getMyListings: () => request('/items/my'),
  createInquiry: (itemId, payload) =>
    request(`/items/${itemId}/inquiries`, { method: 'POST', body: JSON.stringify(payload) }),
  getItemInquiries: (itemId) => request(`/items/${itemId}/inquiries`),
  getMyInquiries: () => request('/items/inquiries/my'),
  respondToInquiry: (inquiryId, payload) =>
    request(`/items/inquiries/${inquiryId}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  matchResources: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') query.set(k, String(v));
    });
    return request(`/items/match?${query.toString()}`);
  },

  // Pricing (Java recursive calculateDepreciation + Dynamic Method Dispatch)
  calculatePricing: (payload) =>
    request('/pricing/calculate', { method: 'POST', body: JSON.stringify(payload) }),

  // Bidding & Multithreading Simulator
  placeBid: (itemId, bidAmount) =>
    request('/bids', { method: 'POST', body: JSON.stringify({ itemId, bidAmount }) }),
  getBidsForItem: (itemId) => request(`/bids/${itemId}`),
  getActiveAuctions: () => request('/bids/active'),
  acceptBid: (bidId) => request(`/bids/accept/${bidId}`, { method: 'POST' }),
  simulateConcurrentBids: (payload) =>
    request('/bids/simulate-concurrent', { method: 'POST', body: JSON.stringify(payload) }),

  // Exchanges
  getExchanges: () => request('/exchanges'),
  proposeExchange: (payload) =>
    request('/exchanges', { method: 'POST', body: JSON.stringify(payload) }),
  acceptExchange: (id) => request(`/exchanges/${id}/accept`, { method: 'POST' }),
  rejectExchange: (id) => request(`/exchanges/${id}/reject`, { method: 'POST' }),

  // Dashboard & Impact
  getDashboard: () => request('/dashboard'),
  getImpact: () => request('/impact'),

  // Academic Resource Library & 5-Year Senior Resource Archive (Phase 5)
  listResources: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/resources${qs ? `?${qs}` : ''}`);
  },
  getSeniorArchive: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/resources/archive${qs ? `?${qs}` : ''}`);
  },
  uploadResource: (formData) => uploadFormData('/resources', formData),
  fetchResourceBlob: (id, mode = 'download') => fetchBlob(`/resources/${id}/${mode}`),
  toggleResourceBookmark: (id) => request(`/resources/${id}/bookmark`, { method: 'POST' }),
  reportResource: (id, payload) =>
    request(`/resources/${id}/report`, { method: 'POST', body: JSON.stringify(payload) }),
  listResourceReports: () => request('/resources/reports'),
  updateResourceReportStatus: (reportId, status) =>
    request(`/resources/reports/${reportId}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteResource: (id) => request(`/resources/${id}`, { method: 'DELETE' }),

  // Lab Manuals & Experiments (Phase 6)
  listLabManuals: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/lab-manuals${qs ? `?${qs}` : ''}`);
  },
  getGroupedLabManuals: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/lab-manuals/grouped${qs ? `?${qs}` : ''}`);
  },
  uploadLabManual: (formData) => uploadFormData('/lab-manuals', formData),
  fetchLabManualBlob: (id, mode = 'download') => fetchBlob(`/lab-manuals/${id}/${mode}`),
  deleteLabManual: (id) => request(`/lab-manuals/${id}`, { method: 'DELETE' }),

  // Notifications Inbox (Phase 8)
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' })
};
