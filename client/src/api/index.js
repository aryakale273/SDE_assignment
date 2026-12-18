import { request } from './http.js';

/** Every call the app makes to the backend, in one place. */
export const authApi = {
  register: (body) => request('/auth/register', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  me: () => request('/auth/me'),
};

export const itemsApi = {
  list: (query) => request('/items', { query }),
  get: (id) => request(`/items/${id}`),
  create: (body) => request('/items', { method: 'POST', body }),
  update: (id, body) => request(`/items/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`/items/${id}`, { method: 'DELETE' }),
};

export const peopleApi = {
  list: () => request('/people'),
  get: (id) => request(`/people/${id}`),
  create: (body) => request('/people', { method: 'POST', body }),
  update: (id, body) => request(`/people/${id}`, { method: 'PATCH', body }),
  remove: (id) => request(`/people/${id}`, { method: 'DELETE' }),
};

export const loansApi = {
  summary: () => request('/loans/summary'),
  list: (query) => request('/loans', { query }),
  create: (body) => request('/loans', { method: 'POST', body }),
  markReturned: (id, body) => request(`/loans/${id}/return`, { method: 'PATCH', body }),
  extend: (id, body) => request(`/loans/${id}/extend`, { method: 'PATCH', body }),
};
