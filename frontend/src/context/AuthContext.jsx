import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

function stored() {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user')) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(stored);

  const keep = useCallback((u) => {
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  useEffect(() => {
    window.addEventListener('lt:signed-out', signOut);
    return () => window.removeEventListener('lt:signed-out', signOut);
  }, [signOut]);

  // Check the saved session once; a 401 signs out through the interceptor.
  useEffect(() => {
    if (localStorage.getItem('token')) api.get('/users/me').then((res) => keep(res.data), () => {});
  }, [keep]);

  async function authenticate(path, body) {
    const { token, ...u } = (await api.post(path, body)).data;
    localStorage.setItem('token', token);
    keep(u);
  }

  const value = {
    user,
    signIn: (email, password) => authenticate('/auth/login', { email, password }),
    signUp: (name, email, password) => authenticate('/auth/register', { name, email, password }),
    signOut,
    updateProfile: async (body) => keep((await api.put('/users/me', body)).data),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
