import { createContext, useContext, useState, useEffect } from 'react';
import api from '../lib/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');
      
      // Clear invalid data
      if (!token || !savedUser || savedUser === 'undefined' || savedUser === 'null') {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        setLoading(false);
        return;
      }
      
      // Try to parse user data
      const parsedUser = JSON.parse(savedUser);
      
      // Validate user object has required properties
      if (parsedUser && parsedUser.id && parsedUser.email) {
        setUser(parsedUser);
      } else {
        // Invalid user object, clear storage
        localStorage.removeItem('user');
        localStorage.removeItem('token');
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      // Clear all auth data on any error
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    try {
      console.log('=== LOGIN START ===');
      console.log('Attempting login with:', email);
      
      const response = await api.post('/login', { email, password });
      
      console.log('=== RESPONSE RECEIVED ===');
      console.log('Full response object:', response);
      console.log('Response data:', response.data);
      console.log('Response data type:', typeof response.data);
      console.log('Response data keys:', Object.keys(response.data || {}));
      
      const responseData = response.data;
      const user = responseData.user;
      const token = responseData.token;
      
      console.log('=== EXTRACTED VALUES ===');
      console.log('User object:', user);
      console.log('User type:', typeof user);
      console.log('Token:', token);
      console.log('Token type:', typeof token);
      
      if (!user || !token) {
        console.error('Missing user or token!');
        console.error('User exists?', !!user);
        console.error('Token exists?', !!token);
        throw new Error('Invalid response from server');
      }
      
      console.log('=== SAVING TO STORAGE ===');
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      
      console.log('=== LOGIN SUCCESS ===');
      console.log('User role:', user.role);
      
      return user;
    } catch (error) {
      console.error('=== LOGIN ERROR ===');
      console.error('Error object:', error);
      console.error('Error message:', error.message);
      console.error('Error response:', error.response);
      
      if (error.response?.status === 422) {
        throw new Error('Invalid email or password');
      } else if (error.response?.status === 401) {
        throw new Error('Invalid credentials');
      } else {
        throw error;
      }
    }
  };

  const register = async (name, email, password, password_confirmation) => {
    try {
      const response = await api.post('/register', {
        name,
        email,
        password,
        password_confirmation,
      });
      const { user, token } = response.data;
      
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);
      
      return user;
    } catch (error) {
      if (error.response?.status === 422) {
        const errors = error.response.data.errors;
        if (errors.email) {
          throw new Error('Email already exists');
        } else if (errors.password) {
          throw new Error('Password must be at least 8 characters');
        }
        throw new Error('Validation failed. Please check your input.');
      } else {
        throw new Error('Registration failed. Please try again.');
      }
    }
  };

  const logout = async () => {
    try {
      await api.post('/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
