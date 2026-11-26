import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { AuthProvider } from '../../store/authStore';
import Login from '../../pages/Login';

describe('Login Page', () => {
  it('renderiza el formulario con campos de cédula y contraseña', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.getByLabelText(/Cédula de Identidad/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Contraseña/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Iniciar Sesión/i })).toBeInTheDocument();
  });

  it('permite al usuario escribir en los campos de entrada', () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </BrowserRouter>
    );

    const cedulaInput = screen.getByLabelText(/Cédula de Identidad/i);
    const passInput = screen.getByLabelText(/Contraseña/i);

    fireEvent.change(cedulaInput, { target: { value: '1234567' } });
    fireEvent.change(passInput, { target: { value: 'Secret123!' } });

    expect(cedulaInput.value).toBe('1234567');
    expect(passInput.value).toBe('Secret123!');
  });

  it('redirige y no muestra el formulario de login si el usuario ya está autenticado', () => {
    localStorage.setItem('access_token', 'fake_access_token');
    localStorage.setItem(
      'user',
      JSON.stringify({ id_usuario: 3, nombre_completo: 'Willian Medina', rol: 'Padre' })
    );

    render(
      <BrowserRouter>
        <AuthProvider>
          <Login />
        </AuthProvider>
      </BrowserRouter>
    );

    expect(screen.queryByLabelText(/Cédula de Identidad/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Iniciar Sesión/i })).not.toBeInTheDocument();

    localStorage.clear();
  });
});
