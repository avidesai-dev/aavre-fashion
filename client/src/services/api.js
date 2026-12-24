import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aavre_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      (error.message === 'Network Error'
        ? 'Unable to connect to the AAVRÉ server. Please ensure the backend is running.'
        : error.message || 'Something went wrong.');
    const enriched = new Error(message);
    enriched.status = error.response?.status;
    enriched.details = error.response?.data?.details;
    return Promise.reject(enriched);
  }
);

export const productApi = {
  list: (params) => api.get('/products', { params }).then((r) => r.data),
  filters: (gender) => api.get('/products/filters', { params: gender ? { gender } : {} }).then((r) => r.data),
  get: (slug) => api.get(`/products/${slug}`).then((r) => r.data),
  create: (data) => api.post('/products', data).then((r) => r.data),
  update: (id, data) => api.put(`/products/${id}`, data).then((r) => r.data),
  remove: (id, archive = false) =>
    api.delete(`/products/${id}`, { params: archive ? { archive: 'true' } : {} }).then((r) => r.data),
};

export const catalogApi = {
  categories: (gender) => api.get('/categories', { params: gender ? { gender } : {} }).then((r) => r.data),
  collections: (params) => api.get('/collections', { params }).then((r) => r.data),
  collectionBySlug: (slug) => api.get(`/collections/${slug}`).then((r) => r.data),
  createCollection: (data) => api.post('/collections', data).then((r) => r.data),
  updateCollection: (id, data) => api.put(`/collections/${id}`, data).then((r) => r.data),
  deleteCollection: (id) => api.delete(`/collections/${id}`).then((r) => r.data),
};

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (data) => api.put('/auth/profile', data).then((r) => r.data),
  updatePassword: (data) => api.put('/auth/password', data).then((r) => r.data),
};

export const bagApi = {
  getCart: () => api.get('/cart').then((r) => r.data),
  addToCart: (data) => api.post('/cart', data).then((r) => r.data),
  syncCart: (items) => api.post('/cart/sync', { items }).then((r) => r.data),
  updateCartItem: (itemId, quantity) => api.put(`/cart/${itemId}`, { quantity }).then((r) => r.data),
  removeCartItem: (itemId) => api.delete(`/cart/${itemId}`).then((r) => r.data),
  clearCart: () => api.delete('/cart').then((r) => r.data),
  getWishlist: () => api.get('/wishlist').then((r) => r.data),
  toggleWishlist: (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data),
};

export const orderApi = {
  create: (data) => api.post('/orders', data).then((r) => r.data),
  mine: () => api.get('/orders/mine').then((r) => r.data),
  byNumber: (orderNumber, email) =>
    api.get(`/orders/${orderNumber}`, { params: email ? { email } : {} }).then((r) => r.data),
};

export const publicApi = {
  settings: () => api.get('/settings').then((r) => r.data),
  subscribe: (email, source = 'footer') => api.post('/newsletter', { email, source }).then((r) => r.data),
};

export const adminApi = {
  overview: () => api.get('/admin/overview').then((r) => r.data),
  orders: (params) => api.get('/admin/orders', { params }).then((r) => r.data),
  updateOrderStatus: (id, data) => api.patch(`/admin/orders/${id}/status`, data).then((r) => r.data),
  inventory: (filter) => api.get('/admin/inventory', { params: filter ? { filter } : {} }).then((r) => r.data),
  updateInventory: (id, data) => api.patch(`/admin/inventory/${id}`, data).then((r) => r.data),
  customers: (search) => api.get('/admin/customers', { params: search ? { search } : {} }).then((r) => r.data),
  customerDetail: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data),
  newsletter: () => api.get('/admin/newsletter').then((r) => r.data),
  updateSettings: (data) => api.put('/admin/settings', data).then((r) => r.data),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append('image', file);
    return api
      .post('/admin/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
};
