
import React, {
  createContext,
  useState,
  useEffect
} from 'react';

import { adminApi } from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }

    setLoading(false);
  }, []);

  const login = async (username, password) => {

    const response = await adminApi.post('/api/auth/login', {
      username: username.trim(),
      password
    });

    const {
      token,
      role,
      id,
      email,
      username: responseUsername
    } = response.data;

    if (!token || !role) {
      throw new Error('Invalid login response from server');
    }

    const normalizedRole = role.toUpperCase();

    if (!['ADMIN', 'MANAGER', 'EMPLOYEE'].includes(normalizedRole)) {
      throw new Error('Invalid user role');
    }

    const userData = {
      id,
      username: responseUsername || email || username,
      email: email || responseUsername || username,
      role: normalizedRole
    };

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));

    setUser(userData);

    return userData;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setUser(null);

    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        loading
      }}
    >
      {!loading && children}
    </AuthContext.Provider>
  );
};
