// Use the Vite dev-server proxy so the browser calls the frontend origin.
// const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';
export const API_BASE_URL =  'https://backend.clfcanada.com/api';
// const API_BASE_URL =  'http://localhost:8000/api';

export const resolveMediaUrl = (path) => {
  if (!path) return '';

  const backendOrigin = new URL(API_BASE_URL, window.location.origin).origin;
  return new URL(path, `${backendOrigin}/`).href;
};

export const SESSION_EXPIRED_EVENT = 'auth:expired';
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please sign in again.';

// Forget the stored login and tell AuthContext, which sends the user to /login.
export const expireSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
};

// API client with common configuration
const apiClient = async (endpoint, options = {}) => {
  const url = `${API_BASE_URL}${endpoint}`;

  // Only set Content-Type to application/json if not sending FormData
  let headers = { ...options.headers };
  headers['Accept'] = 'application/json';
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const config = {
    headers,
    ...options,
  };

  // Add token to headers if it exists
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);

    // The login endpoint also answers 401, but for a wrong username or password.
    if (response.status === 401 && endpoint !== '/admin/login') {
      expireSession();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return { success: true, data };
  } catch (error) {
    return {
      success: false,
      error: error.message || 'Network error occurred'
    };
  }
};

export default apiClient;
