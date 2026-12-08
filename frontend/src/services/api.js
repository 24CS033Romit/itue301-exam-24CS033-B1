import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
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

export default api;
