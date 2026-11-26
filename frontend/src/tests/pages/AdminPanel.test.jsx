import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import AdminPanel from '../../pages/AdminPanel';
import client from '../../api/client';

vi.mock('../../api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

describe('AdminPanel — Creación de usuarios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    client.get.mockImplementation((url) => {
      if (url === '/usuarios/?is_active=true' || url === '/usuarios/') {
        return Promise.resolve({
          data: [
            {
              id_usuario: 2,
              nombre_completo: 'Prof. Activo',
              cedula: '2222222',
              correo: null,
              rol: 'Profesor',
              is_active: true,
              fecha_registro: '2026-11-01T10:00:00Z',
            },
          ],
        });
      }
      if (url === '/usuarios/?is_active=false') {
        return Promise.resolve({
          data: [
            {
              id_usuario: 9,
              nombre_completo: 'Usuario Eliminado',
              cedula: '9999999',
              correo: null,
              rol: 'Padre',
              is_active: false,
              fecha_registro: '2026-10-15T10:00:00Z',
            },
          ],
        });
      }
      if (url === '/cursos/') {
        return Promise.resolve({ data: [] });
      }
      return Promise.resolve({ data: [] });
    });
  });

  const abrirFormularioUsuario = async () => {
    render(<AdminPanel />);
    const btnAbrir = await screen.findByRole('button', { name: /\+ Registrar Usuario/i });
    fireEvent.click(btnAbrir);
  };

  it('muestra dos campos de contraseña y un botón para ver/ocultar la contraseña', async () => {
    await abrirFormularioUsuario();

    const passInput = screen.getByLabelText(/Contraseña Inicial/i);
    const confirmInput = screen.getByLabelText(/Confirmar Contraseña/i);
    const toggleBtn = screen.getByRole('button', { name: /Ver contraseña/i });

    expect(passInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');

    fireEvent.click(toggleBtn);
    expect(passInput).toHaveAttribute('type', 'text');
    expect(confirmInput).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: /Ocultar contraseña/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ocultar contraseña/i }));
    expect(passInput).toHaveAttribute('type', 'password');
    expect(confirmInput).toHaveAttribute('type', 'password');
  });

  it('impide crear el usuario si las contraseñas no coinciden', async () => {
    await abrirFormularioUsuario();

    fireEvent.change(screen.getByPlaceholderText(/Lic\. Pedro Danieli/i), {
      target: { value: 'Ana Gómez' },
    });
    fireEvent.change(screen.getByPlaceholderText(/4567890/i), {
      target: { value: '5551234' },
    });
    fireEvent.change(screen.getByLabelText(/Contraseña Inicial/i), {
      target: { value: 'ClaveSegura1' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: 'OtraClave2' },
    });

    expect(screen.getByText('Las contraseñas no coinciden.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Guardar Usuario/i }));

    expect(client.post).not.toHaveBeenCalled();
    expect(screen.getAllByText('Las contraseñas no coinciden.').length).toBeGreaterThanOrEqual(1);
  });

  it('crea el usuario cuando ambas contraseñas coinciden y tienen al menos 6 caracteres', async () => {
    client.post.mockResolvedValueOnce({
      data: {
        id_usuario: 10,
        nombre_completo: 'Ana Gómez',
        cedula: '5551234',
        correo: null,
        rol: 'Padre',
        fecha_registro: '2026-11-26T12:00:00Z',
      },
    });

    await abrirFormularioUsuario();

    fireEvent.change(screen.getByPlaceholderText(/Lic\. Pedro Danieli/i), {
      target: { value: 'Ana Gómez' },
    });
    fireEvent.change(screen.getByPlaceholderText(/4567890/i), {
      target: { value: '5551234' },
    });
    fireEvent.change(screen.getByLabelText(/Contraseña Inicial/i), {
      target: { value: 'ClaveSegura1' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar Contraseña/i), {
      target: { value: 'ClaveSegura1' },
    });

    expect(screen.getByText('Las contraseñas coinciden.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Guardar Usuario/i }));

    await waitFor(() => {
      expect(client.post).toHaveBeenCalledWith('/usuarios/', {
        nombre_completo: 'Ana Gómez',
        cedula: '5551234',
        correo: null,
        rol: 'Padre',
        password: 'ClaveSegura1',
      });
    });

    expect(await screen.findByText(/Usuario Ana Gómez creado con éxito\./i)).toBeInTheDocument();
  });

  it('permite consultar la lista de usuarios eliminados y restaurarlos', async () => {
    client.patch.mockResolvedValueOnce({
      data: {
        id_usuario: 9,
        nombre_completo: 'Usuario Eliminado',
        cedula: '9999999',
        correo: null,
        rol: 'Padre',
        is_active: true,
        fecha_registro: '2026-10-15T10:00:00Z',
      },
    });

    render(<AdminPanel />);

    expect(await screen.findByText('Prof. Activo')).toBeInTheDocument();
    expect(screen.queryByText('Usuario Eliminado')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ver eliminados \(1\)/i }));

    expect(await screen.findByText('Usuario Eliminado')).toBeInTheDocument();
    expect(screen.getByText('Dado de baja')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Restaurar/i }));

    await waitFor(() => {
      expect(client.patch).toHaveBeenCalledWith('/usuarios/9/', { is_active: true });
    });

    expect(await screen.findByText(/Usuario Usuario Eliminado restaurado con éxito\./i)).toBeInTheDocument();
  });
});
