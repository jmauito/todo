import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Register from './Register.jsx';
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

describe('Register', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza el formulario con todos sus campos', () => {
    renderWithAuth(<Register />, { token: null });

    expect(screen.getByPlaceholderText('¿Cómo quieres que te llamemos?')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Elige un nombre de usuario')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Elige una contraseña')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /crear cuenta/i })).toBeInTheDocument();
  });

  it('muestra error cuando el nombre de usuario ya existe', async () => {
    api.register.mockRejectedValue({
      response: { data: { message: 'El nombre de usuario ya existe' } },
    });
    const user = userEvent.setup();
    renderWithAuth(<Register />, { token: null });

    await user.type(screen.getByPlaceholderText('¿Cómo quieres que te llamemos?'), 'Juan');
    await user.type(screen.getByPlaceholderText('Elige un nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Elige una contraseña'), 'pass123');
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    await waitFor(() => {
      expect(screen.getByText('El nombre de usuario ya existe')).toBeInTheDocument();
    });
  });

  it('llama a login() del contexto con el token y nickname al registrarse correctamente', async () => {
    api.register.mockResolvedValue({ data: { token: 'jwt-token', nickname: 'Juan' } });
    const loginFn = vi.fn();
    const user = userEvent.setup();
    renderWithAuth(<Register />, { token: null, login: loginFn });

    await user.type(screen.getByPlaceholderText('¿Cómo quieres que te llamemos?'), 'Juan');
    await user.type(screen.getByPlaceholderText('Elige un nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Elige una contraseña'), 'pass123');
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    await waitFor(() => {
      expect(loginFn).toHaveBeenCalledWith('jwt-token', 'Juan');
    });
  });

  it('deshabilita el botón mientras procesa el registro', async () => {
    api.register.mockReturnValue(new Promise(() => {}));
    const user = userEvent.setup();
    renderWithAuth(<Register />, { token: null });

    await user.type(screen.getByPlaceholderText('¿Cómo quieres que te llamemos?'), 'Juan');
    await user.type(screen.getByPlaceholderText('Elige un nombre de usuario'), 'juan');
    await user.type(screen.getByPlaceholderText('Elige una contraseña'), 'pass');
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    expect(screen.getByRole('button', { name: /creando cuenta/i })).toBeDisabled();
  });
});
