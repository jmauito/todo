import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../contexts/AuthContext.jsx';

/**
 * Renderiza un componente envuelto en AuthContext y MemoryRouter.
 * Devuelve las funciones de contexto junto con las utilidades de RTL.
 */
export function renderWithAuth(ui, {
  token = 'fake-token',
  nickname = 'TestUser',
  login = vi.fn(),
  logout = vi.fn(),
  initialEntries = ['/'],
} = {}) {
  const contextValue = { token, nickname, login, logout };

  return {
    login,
    logout,
    ...render(
      <AuthContext.Provider value={contextValue}>
        <MemoryRouter initialEntries={initialEntries}>
          {ui}
        </MemoryRouter>
      </AuthContext.Provider>
    ),
  };
}
