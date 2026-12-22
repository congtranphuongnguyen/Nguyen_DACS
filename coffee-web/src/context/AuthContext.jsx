import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const user = await api.getMe();
      setCurrentUser(user);
      return user;
    } catch {
      setCurrentUser(null);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    // Clean up legacy insecure localStorage auth/loyalty keys if present
    localStorage.removeItem('registeredUsers');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isCoffeeLover');
    localStorage.removeItem('ordersCount');
    localStorage.removeItem('ritual_orders');
    localStorage.removeItem('activeReward');
    refreshUser();
  }, [refreshUser]);

  const login = async (credentials) => {
    try {
      const user = await api.login({
        email: credentials.email,
        password: credentials.password,
      });
      setCurrentUser(user);
      return { success: true, user };
    } catch (error) {
      return { success: false, message: error.message || 'Đăng nhập thất bại.' };
    }
  };

  const register = async (newUser) => {
    try {
      await api.register({
        fullName: newUser.fullName,
        email: newUser.email,
        password: newUser.password,
      });
      return { success: true };
    } catch (error) {
      return { success: false, message: error.message || 'Đăng ký thất bại.' };
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch {
      // Clear local auth state even if network request fails
    } finally {
      localStorage.removeItem('isCoffeeLover');
      localStorage.removeItem('ordersCount');
      setCurrentUser(null);
    }
  };

  const changePassword = async ({ currentPassword, newPassword, confirmNewPassword }) => {
    try {
      const result = await api.changePassword({ currentPassword, newPassword, confirmNewPassword });
      return { success: true, message: result?.message || 'Đổi mật khẩu thành công.' };
    } catch (error) {
      return { success: false, message: error.message || 'Đổi mật khẩu thất bại.' };
    }
  };

  const isLoggedIn = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      currentUser,
      authLoading,
      isLoggedIn,
      isAdmin,
      login,
      register,
      logout,
      changePassword,
      refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
