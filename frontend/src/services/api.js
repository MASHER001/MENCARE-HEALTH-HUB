const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const buildHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

async function request(endpoint, { method = 'GET', body, token = null } = {}) {
  let response;

  try {
    response = await fetch(`${BASE_URL}${endpoint}`, {
      method,
      headers: buildHeaders(token),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('The service is currently unavailable. Please try again later.');
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const payload = await response.json();

      if (typeof payload.detail === 'string') {
        message = payload.detail;
      } else if (Array.isArray(payload.detail)) {
        message = payload.detail
          .map((item) => item.msg || 'Invalid value')
          .join('; ');
      } else if (payload.message) {
        message = payload.message;
      }
    } catch {
      message = response.statusText || message;
    }

    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json().catch(() => ({}));
}

export const getStoredToken = () => localStorage.getItem('mencare_token');

// --- Admin auth -------------------------------------------------------------

export const loginAdmin = async (credentials) => {
  return request('/api/v1/admin/login', {
    method: 'POST',
    body: credentials,
  });
};

// --- Public content ---------------------------------------------------------

export const getCategories = async () => {
  return request('/api/v1/categories', { method: 'GET' });
};

export const getConditions = async () => {
  return request('/api/v1/conditions', { method: 'GET' });
};

export const getSymptoms = async () => {
  return request('/api/v1/symptoms', { method: 'GET' });
};

export const getFacilities = async () => {
  return request('/api/v1/facilities', { method: 'GET' });
};

export const searchContentApi = async (query) => {
  return request(`/api/v1/search?q=${encodeURIComponent(query)}`, { method: 'GET' });
};

// --- Health facts -----------------------------------------------------------

export const getHealthFacts = async () => {
  return request('/api/v1/health-facts', { method: 'GET' });
};

export const createHealthFact = async (payload) => {
  return request('/api/v1/health-facts', {
    method: 'POST',
    body: payload,
    token: getStoredToken(),
  });
};

export const updateHealthFact = async (id, payload) => {
  return request(`/api/v1/health-facts/${id}`, {
    method: 'PUT',
    body: payload,
    token: getStoredToken(),
  });
};

export const deleteHealthFact = async (id) => {
  return request(`/api/v1/health-facts/${id}`, {
    method: 'DELETE',
    token: getStoredToken(),
  });
};

// --- Myth vs fact -----------------------------------------------------------

const fromMythFactApi = (item) => {
  if (!item || typeof item !== 'object') {
    return item;
  }

  return {
    ...item,
    sourceUrl: item.sourceUrl ?? item.source_url ?? '',
    reviewDate: item.reviewDate ?? item.review_date ?? '',
  };
};

const toMythFactPayload = (payload) => {
  const {
    sourceUrl,
    reviewDate,
    id,
    created_at: createdAt,
    updated_at: updatedAt,
    source_url: legacySourceUrl,
    review_date: legacyReviewDate,
    ...rest
  } = payload || {};

  const body = { ...rest };

  if (sourceUrl !== undefined) {
    body.source_url = sourceUrl ? sourceUrl.trim() : null;
  } else if (legacySourceUrl !== undefined) {
    body.source_url = legacySourceUrl || null;
  }

  if (reviewDate) {
    body.review_date = reviewDate;
  } else if (legacyReviewDate) {
    body.review_date = legacyReviewDate;
  }

  return body;
};

export const getMythFacts = async () => {
  const data = await request('/api/v1/myth-facts', { method: 'GET' });
  return Array.isArray(data) ? data.map(fromMythFactApi) : data;
};

export const createMythFact = async (payload) => {
  const data = await request('/api/v1/myth-facts', {
    method: 'POST',
    body: toMythFactPayload(payload),
    token: getStoredToken(),
  });
  return fromMythFactApi(data);
};

export const updateMythFact = async (id, payload) => {
  const data = await request(`/api/v1/myth-facts/${id}`, {
    method: 'PUT',
    body: toMythFactPayload(payload),
    token: getStoredToken(),
  });
  return fromMythFactApi(data);
};

export const deleteMythFact = async (id) => {
  return request(`/api/v1/myth-facts/${id}`, {
    method: 'DELETE',
    token: getStoredToken(),
  });
};
