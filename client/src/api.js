import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('dance_token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('dance_token');
      // Force user back to login when token is expired/invalid.
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export const loginAdmin = async (credentials) => {
  const response = await apiClient.post('/auth/login', credentials);
  return response.data;
};

export const fetchCustomers = async () => {
  const response = await apiClient.get('/customers');
  return response.data;
};

export const createCustomer = async (data) => {
  const response = await apiClient.post('/customers', data);
  return response.data;
};

export const updateCustomer = async (id, data) => {
  const response = await apiClient.put(`/customers/${id}`, data);
  return response.data;
};

export const deleteCustomer = async (id) => {
  const response = await apiClient.delete(`/customers/${id}`);
  return response.data;
};

export const fetchEnrollments = async () => {
  const response = await apiClient.get('/enrollments');
  return response.data;
};

export const createEnrollment = async (data) => {
  const response = await apiClient.post('/enrollments', data);
  return response.data;
};

export const fetchPayments = async () => {
  const response = await apiClient.get('/payments');
  return response.data;
};

export const createPayment = async (data) => {
  const response = await apiClient.post('/payments', data);
  return response.data;
};

export const createReceipt = async (data) => {
  const response = await apiClient.post('/receipts', data);
  return response.data;
};

export const fetchReceipts = async () => {
  const response = await apiClient.get('/receipts');
  return response.data;
};

export const fetchReceiptById = async (id) => {
  const response = await apiClient.get(`/receipts/${id}`);
  return response.data;
};

export const updateReceipt = async (id, data) => {
  const response = await apiClient.put(`/receipts/${id}`, data);
  return response.data;
};
