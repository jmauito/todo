import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Home from './Home.jsx';
import { renderWithAuth } from '../test-utils/renderWithAuth.jsx';

describe('Home', () => {
  it('muestra las opciones de ingresar y crear usuario', () => {
    renderWithAuth(<Home />, { token: null });

    expect(screen.getByRole('button', { name: /ingresar/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /crear usuario/i })).toBeInTheDocument();
  });

  it('no muestra las opciones de inicio si el usuario ya tiene sesión activa (PrivateRoute)', () => {
    // Con token activo, Home renderiza <Navigate> — los botones no aparecen
    renderWithAuth(<Home />, { token: 'valid-token' });

    expect(screen.queryByRole('button', { name: /ingresar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /crear usuario/i })).not.toBeInTheDocument();
  });
});
