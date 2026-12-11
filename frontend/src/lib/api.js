import axios from 'axios';

const api = axios.create({ baseURL: '/api/v1' });

if (import.meta.env.VITE_DEMO === 'true') {
  api.defaults.adapter = async (config) => (await import('../demo/server.js')).handle(config);
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // Streaks and "today" depend on where the learner is, not where the server is.
  config.headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const signingIn = error.config?.url?.startsWith('/auth/');
  if (error.response?.status === 401 && !signingIn) window.dispatchEvent(new Event('lt:signed-out'));
  return Promise.reject(error);
});

/** A sentence to show the user for any failed request. */
export function errorText(error) {
  if (error.response?.data?.message) return error.response.data.message;
  return "Can't reach the LearnTrack server. Check that it's running, then try again.";
}

/** Tell every mounted page that study data has changed. */
export function announceChange() {
  window.dispatchEvent(new Event('lt:changed'));
}

export default api;
