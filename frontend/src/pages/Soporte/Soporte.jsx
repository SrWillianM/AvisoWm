import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../store/authStore';
import styles from './Soporte.module.css';

export default function Soporte() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'Administrador';

  const [reportes, setReportes] = useState([]);
  const [loadingReportes, setLoadingReportes] = useState(true);
  const [showFormTicket, setShowFormTicket] = useState(false);
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const cargarReportes = async () => {
    try {
      setLoadingReportes(true);
      const res = await client.get('/soporte/');
      setReportes(res.data.results || res.data);
    } catch {
      setFeedback({ text: 'Error al cargar reportes de soporte.', type: 'error' });
    } finally {
      setLoadingReportes(false);
    }
  };

  useEffect(() => {
    cargarReportes();
  }, []);

  const handleCrearTicket = async (e) => {
    e.preventDefault();
    setFeedback({ text: '', type: '' });
    try {
      const { data } = await client.post('/soporte/', {
        asunto,
        mensaje,
      });
      setReportes((prev) => [data, ...prev]);
      setFeedback({ text: 'Reporte enviado correctamente.', type: 'success' });
      setShowFormTicket(false);
      setAsunto('');
      setMensaje('');
    } catch {
      setFeedback({ text: 'Error al enviar reporte de soporte.', type: 'error' });
    }
  };

  const handleCambiarEstadoSoporte = async (idReporte, nuevoEstado) => {
    try {
      const { data } = await client.patch(`/soporte/${idReporte}/`, {
        estado: nuevoEstado,
      });
      setReportes((prev) =>
        prev.map((r) => (r.id_reporte === idReporte ? { ...r, estado: data.estado } : r))
      );
      setFeedback({
        text: `Estado actualizado a "${nuevoEstado === 'En_Revision' ? 'En Revisión' : nuevoEstado}".`,
        type: 'success',
      });
    } catch {
      setFeedback({ text: 'No se pudo actualizar el estado.', type: 'error' });
    }
  };

  return (
    <div className="page-container">
      <div className={styles.headerRow}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Soporte Técnico</h1>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setShowFormTicket(!showFormTicket)}
        >
          {showFormTicket ? 'Cancelar' : '+ Enviar Reporte'}
        </button>
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {showFormTicket && (
        <form onSubmit={handleCrearTicket} className={`card ${styles.formBox}`}>
          <h2 className="page-subtitle">Nuevo Reporte</h2>
          <div className="form-group">
            <label className="form-label" htmlFor="soporte-asunto">Asunto</label>
            <input
              id="soporte-asunto"
              className="form-input"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              placeholder="Ej: Dificultad para visualizar avisos"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="soporte-mensaje">Mensaje</label>
            <textarea
              id="soporte-mensaje"
              className="form-input"
              rows={3}
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              placeholder="Describa el inconveniente..."
              required
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Enviar</button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowFormTicket(false)}
            >
              Cerrar
            </button>
          </div>
        </form>
      )}

      {loadingReportes ? (
        <LoadingSpinner />
      ) : reportes.length === 0 ? (
        <div className="empty-state">
          <p>No hay reportes de soporte registrados.</p>
        </div>
      ) : (
        <div className={styles.ticketsList}>
          {reportes.map((rep) => (
            <article key={rep.id_reporte} className={`card ${styles.ticketCard}`}>
              <div className={styles.ticketHeader}>
                <h2 className={styles.ticketTitle}>{rep.asunto}</h2>
                <span
                  className={`badge ${
                    rep.estado === 'Resuelto'
                      ? 'badge-success'
                      : rep.estado === 'En_Revision'
                      ? 'badge-warning'
                      : 'badge-danger'
                  }`}
                >
                  {rep.estado === 'En_Revision' ? 'En Revisión' : rep.estado}
                </span>
              </div>
              <p className="text-sm text-muted mb-4">{rep.mensaje}</p>

              <div className={styles.ticketFooter}>
                <span className="text-xs text-muted">
                  {rep.usuario_nombre || `Usuario #${rep.id_usuario}`} —{' '}
                  {new Date(rep.fecha_envio).toLocaleDateString('es-PY', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>

                {isAdmin && (
                  <div className={styles.estadoControl}>
                    <label htmlFor={`estado-${rep.id_reporte}`} className="text-xs font-semibold">
                      Estado:
                    </label>
                    <select
                      id={`estado-${rep.id_reporte}`}
                      className={`form-input ${styles.estadoSelect}`}
                      value={rep.estado}
                      onChange={(e) => handleCambiarEstadoSoporte(rep.id_reporte, e.target.value)}
                    >
                      <option value="Pendiente">Pendiente</option>
                      <option value="En_Revision">En Revisión</option>
                      <option value="Resuelto">Resuelto</option>
                    </select>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
