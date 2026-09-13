import { createContext, useContext, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

const loadStoredUser = () => {
  try {
    const token = localStorage.getItem('nyayasanhita_token');
    return token ? JSON.parse(localStorage.getItem('nyayasanhita_user')) : null;
  } catch { return null; }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);

  const login = async (credentials) => {
    const data = await api.login(credentials);
    localStorage.setItem('nyayasanhita_token', data.token);
    localStorage.setItem('nyayasanhita_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('nyayasanhita_token');
    localStorage.removeItem('nyayasanhita_user');
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
