import React, { createContext, useContext, useState } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [nickname, setNickname] = useState(() => localStorage.getItem('nickname'));

  const login = (newToken, newNickname) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('nickname', newNickname);
    setToken(newToken);
    setNickname(newNickname);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('nickname');
    setToken(null);
    setNickname(null);
  };

  return (
    <AuthContext.Provider value={{ token, nickname, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
