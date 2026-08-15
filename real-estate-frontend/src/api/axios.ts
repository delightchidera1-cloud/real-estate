import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api', // Must point to the Node.js backend!
});

// Add a request interceptor to automatically attach the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle 401 and 403 errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        // Token is invalid or expired, clear local storage and redirect
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      } else if (error.response.status === 403) {
        // Account might be suspended
        if (error.response.data?.error === 'Your account is suspended. Access denied.') {
          const storedUser = localStorage.getItem('user');
          if (storedUser) {
            try {
              const user = JSON.parse(storedUser);
              if (!user.isSuspended) {
                user.isSuspended = true;
                localStorage.setItem('user', JSON.stringify(user));
                window.dispatchEvent(new Event('authChange'));
              }
            } catch (e) {}
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;