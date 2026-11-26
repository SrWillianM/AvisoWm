import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import GestionAvisos from '../../pages/GestionAvisos';
import AuthContext from '../../store/authStore';
import client from '../../api/client';

vi.mock('../../api/client', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('GestionAvisos — Vigencia y Avisos Expirados', () => {
  const mockAdminUser = {
    id_usuario: 1,
    nombre_completo: 'Director General',
    rol: 'Administrador',
  };

  const mockAvisos = [
    {
      id_aviso: 1,
      titulo: 'Aviso Vigente Hoy',
      contenido: 'Contenido vigente.',
      tipo_aviso: 'General',
      estado_activo: true,
      fecha_publicacion: '2026-11-26T08:00:00Z',
      fecha_inicio: '2026-11-26T08:00:00Z',
      fecha_fin: '2099-12-31T23:59:00Z',
      esta_expirado: false,
      esta_programado: false,
    },
    {
      id_aviso: 2,
      titulo: 'Aviso Expirado Ayer',
      contenido: 'Contenido vencido.',
      tipo_aviso: 'General',
      estado_activo: true,
      fecha_publicacion: '2026-11-20T08:00:00Z',
      fecha_inicio: '2026-11-20T08:00:00Z',
      fecha_fin: '2026-11-21T23:59:00Z',
      esta_expirado: true,
      esta_programado: false,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    client.get.mockImplementation((url) => {
      if (url === '/avisos/') return Promise.resolve({ data: { results: mockAvisos } });
      if (url === '/cursos/') return Promise.resolve({ data: { results: [] } });
      return Promise.resolve({ data: [] });
    });
  });

  it('inicializa la hora de fin por defecto a las 23:59 y separa avisos vigentes de expirados', async () => {
    render(
      <AuthContext.Provider value={{ user: mockAdminUser, isAuthenticated: true, loading: false }}>
        <GestionAvisos />
      </AuthContext.Provider>
    );

    const horaFinInput = await screen.findByLabelText(/Hora de fin/i);
    expect(horaFinInput.value).toBe('23:59');

    // Por defecto muestra vigentes
    expect(await screen.findByText('Aviso Vigente Hoy')).toBeInTheDocument();
    expect(screen.queryByText('Aviso Expirado Ayer')).not.toBeInTheDocument();

    // Al cambiar a la pestaña de Avisos Expirados muestra el expirado
    fireEvent.click(screen.getByRole('button', { name: /Avisos Expirados \(1\)/i }));
    await waitFor(() => {
      expect(screen.getByText('Aviso Expirado Ayer')).toBeInTheDocument();
      expect(screen.queryByText('Aviso Vigente Hoy')).not.toBeInTheDocument();
    });
  });
});
