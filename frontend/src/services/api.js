import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (!config.headers.Authorization) {
    const storedToken = localStorage.getItem('swiftparcel_token');
    if (storedToken) {
      config.headers.Authorization = `Bearer ${storedToken}`;
    }
  }
  return config;
});

export function extractErrorMessage(err, fallbackMessage) {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }

  if (err?.code === 'ECONNABORTED') {
    return 'Request timed out. Please verify the backend server and database connection.';
  }

  if (!err?.response) {
    return 'Cannot connect to the SwiftParcel backend server. Ensure the backend is running on port 5000.';
  }

  return `${fallbackMessage} (HTTP ${err.response.status})`;
}

function authHeaders(token) {
  return {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };
}

export async function login(credentials) {
  const response = await api.post('/auth/login', credentials);
  return response.data;
}

export async function register(userData) {
  const response = await api.post('/auth/register', userData);
  return response.data;
}

export async function getHubs() {
  const response = await api.get('/hubs');
  return response.data;
}

export async function getHubsWithCacheInfo() {
  const response = await api.get('/hubs');
  return {
    ...response.data,
    cacheStatus: response.headers?.['x-cache'] || null,
  };
}

export async function createParcel(parcelData, token) {
  const response = await api.post('/parcels', parcelData, authHeaders(token));
  return response.data;
}

export async function getMyParcels(token) {
  const response = await api.get('/parcels/my', authHeaders(token));
  return response.data;
}

export async function cancelParcel(parcelId, token) {
  const response = await api.patch(
    `/parcels/${parcelId}/cancel`,
    {},
    authHeaders(token)
  );
  return response.data;
}

export async function getAgentParcels(token) {
  const response = await api.get('/parcels', authHeaders(token));
  return response.data;
}

export async function updateParcelStatus(parcelId, status, token) {
  const response = await api.patch(
    `/parcels/${parcelId}/status`,
    { status },
    authHeaders(token)
  );
  return response.data;
}

export async function toggleHubStatus(hubId, token) {
  const response = await api.patch(`/hubs/${hubId}`, {}, authHeaders(token));
  return response.data;
}

export default api;
