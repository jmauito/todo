import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from './Login.jsx';
import { renderWithAuth } from '../test-utils/renderWithAuth.jsx';
import * as api from '../services/api.js';

vi.mock('../services/api.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  getTodos: vi.fn(),
  createTodo: vi.fn(),
  updateTodo: vi.fn(),
  deleteTodo: vi.fn(),
  reorderTodos: vi.fn(),
}));

describe('Login', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el formulario con todos sus campos', () => {
    renderWithAuth(<Login />, { token: null });

    expect(screen.getByPlaceholderText('Tu nombre de usuario')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Tu contraseña')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ingresar/i })).toBeInTheDocument();
  });

  it('muestra error cuando las credenciales son inválidas', async () => {
    api.login.mockRejectedValue({
      response: { data: { message: 'Credenciales inválidas' } },
    });
    const user = userEvent.setup();
    renderWithAuth(<Login />, { token: null });

    await user.type(screen.getByPlaceholderText('Tu nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Tu contraseña'), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(screen.getByText('Credenciales inválidas')).toBeInTheDocument();
    });
  });

  it('llama a login() del contexto con el token y nickname al ingresar correctamente', async () => {
    api.login.mockResolvedValue({ data: { token: 'jwt-token', nickname: 'Juan' } });
    const loginFn = vi.fn();
    const user = userEvent.setup();
    renderWithAuth(<Login />, { token: null, login: loginFn });

    await user.type(screen.getByPlaceholderText('Tu nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Tu contraseña'), 'pass123');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    await waitFor(() => {
      expect(loginFn).toHaveBeenCalledWith('jwt-token', 'Juan');
    });
  });

  it('deshabilita el botón mientras procesa el ingreso', async () => {
    // login que nunca resuelve para mantener el estado "loading"
    api.login.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderWithAuth(<Login />, { token: null });

    await user.type(screen.getByPlaceholderText('Tu nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Tu contraseña'), 'pass');
    await user.click(screen.getByRole('button', { name: /ingresar/i }));

    expect(screen.getByRole('button', { name: /ingresando/i })).toBeDisabled();
  });

  it('muestra enlace para ir a crear usuario', () => {
    renderWithAuth(<Login />, { token: null });
    expect(screen.getByRole('button', { name: /crear usuario/i })).toBeInTheDocument();
  });
});
