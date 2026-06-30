import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request Interceptor: Attach JWT Token & Multi-tenancy Headers
apiClient.interceptors.request.use(
  (config) => {
    // Attach JWT Token from localStorage if available
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach multi-tenancy headers if authUser session exists
    try {
      const authUserStr = sessionStorage.getItem('authUser');
      if (authUserStr) {
        const user = JSON.parse(authUserStr);
        if (user?.roleCode && !config.headers['x-user-role']) {
          config.headers['x-user-role'] = user.roleCode;
        }
        if (user?.orgId && !config.headers['x-org-id']) {
          config.headers['x-org-id'] = String(user.orgId);
        }
        if (user?.id && !config.headers['x-user-id']) {
          config.headers['x-user-id'] = String(user.id);
        }
      }
    } catch (e) {
      console.error('Error attaching session headers to request:', e);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor: Global Auth Handling (401 Unauthorized)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('401 Unauthorized received. Resetting auth session...');
      // Clear auth tokens and session storage
      localStorage.removeItem('token');
      sessionStorage.removeItem('authUser');
      sessionStorage.removeItem('loginTime');

      // Notify SPA state to show login screen cleanly without causing a 404/white screen
      window.dispatchEvent(new Event('auth:unauthorized'));
      if (window.location.pathname !== '/' && window.location.pathname !== '/index.html') {
        window.location.href = '/';
      }
    }

    // Extract human readable error message
    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected network error occurred';

    return Promise.reject(new Error(errorMessage));
  }
);

export default apiClient;
