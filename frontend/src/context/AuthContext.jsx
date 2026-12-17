import { useState } from 'react';
import api from '../api';
import { AuthContext } from './useAuth';

function readStoredUser() {
  try {
    const raw = localStorage.getItem('darshan_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);

  const saveUser = (userData) => {
    localStorage.setItem('darshan_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (email, password, adminOnly = false) => {
    const { data } = await api.post(adminOnly ? '/auth/admin/login' : '/auth/login', { email, password });
    saveUser(data);
    return data;
  };

  const register = async (name, email, password) => {
    const { data } = await api.post('/auth/register', { name, email, password });
    saveUser(data);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('darshan_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
