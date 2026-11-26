import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Cartelera from './pages/Cartelera';
import GestionAvisos from './pages/GestionAvisos';
import Directorio from './pages/Directorio';
import Soporte from './pages/Soporte';
import AdminPanel from './pages/AdminPanel';
import { useAuth } from './store/authStore';

export default function App() {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) {
    return (
      <div
        className="spinner-center"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="spinner" />
      </div>
    );
  }

  const getHomeRoute = () => {
    if (!isAuthenticated) return '/login';
    if (user?.rol === 'Administrador') return '/admin';
    if (user?.rol === 'Profesor') return '/gestion-avisos';
    return '/cartelera';
  };

  return (
    <div className="app-root">
      {isAuthenticated && <Navbar />}

      <main>
        <Routes>
          {/* Ruta raíz explícita con redirección al home según rol o a login */}
          <Route
            path="/"
            element={<Navigate to={getHomeRoute()} replace />}
          />
          <Route
            index
            element={<Navigate to={getHomeRoute()} replace />}
          />

          {/* Ruta pública con redirección si ya hay sesión activa */}
          <Route
            path="/login"
            element={
              isAuthenticated ? <Navigate to={getHomeRoute()} replace /> : <Login />
            }
          />

          {/* Rutas protegidas */}
          <Route
            path="/cartelera"
            element={
              <ProtectedRoute>
                <Cartelera />
              </ProtectedRoute>
            }
          />

          <Route
            path="/gestion-avisos"
            element={
              <ProtectedRoute roles={['Administrador', 'Profesor']}>
                <GestionAvisos />
              </ProtectedRoute>
            }
          />

          <Route
            path="/directorio"
            element={
              <ProtectedRoute>
                <Directorio />
              </ProtectedRoute>
            }
          />

          <Route
            path="/soporte"
            element={
              <ProtectedRoute>
                <Soporte />
              </ProtectedRoute>
            }
          />

          <Route
            path="/contactos-y-soporte"
            element={<Navigate to="/directorio" replace />}
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['Administrador']}>
                <AdminPanel />
              </ProtectedRoute>
            }
          />

          {/* Redirección por defecto */}
          <Route
            path="*"
            element={<Navigate to={getHomeRoute()} replace />}
          />
        </Routes>
      </main>
    </div>
  );
}
