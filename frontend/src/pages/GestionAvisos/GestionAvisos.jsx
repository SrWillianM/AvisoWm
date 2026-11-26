import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../store/authStore';
import styles from './GestionAvisos.module.css';

// Helpers para manejo de fecha y hora local en inputs HTML
const pad2 = (n) => String(n).padStart(2, '0');
const toLocalDateStr = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const toLocalTimeStr = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

const formatFechaHora = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-PY', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export default function GestionAvisos() {
  const { user } = useAuth();
  const [avisos, setAvisos] = useState([]);
  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [tabLista, setTabLista] = useState('vigentes'); // 'vigentes' | 'expirados'

  const isAdmin = user?.rol === 'Administrador';

  // Estado del formulario
  const ahoraInit = new Date();
  const [titulo, setTitulo] = useState('');
  const [contenido, setContenido] = useState('');
  const [tipoAviso, setTipoAviso] = useState(isAdmin ? 'General' : 'Especifico');
  const [idCurso, setIdCurso] = useState('');
  const [fechaInicioDate, setFechaInicioDate] = useState(toLocalDateStr(ahoraInit));
  const [fechaInicioTime, setFechaInicioTime] = useState(toLocalTimeStr(ahoraInit));
  const [fechaFinDate, setFechaFinDate] = useState('');
  const [fechaFinTime, setFechaFinTime] = useState('23:59');
  const [editingId, setEditingId] = useState(null);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [avisosRes, cursosRes] = await Promise.all([
        client.get('/avisos/'),
        client.get('/cursos/'),
      ]);
      const listAvisos = avisosRes.data.results || avisosRes.data;
      setAvisos(Array.isArray(listAvisos) ? listAvisos : []);
      const listCursos = cursosRes.data.results || cursosRes.data;
      setCursos(Array.isArray(listCursos) ? listCursos : []);
    } catch {
      setError('Error al cargar datos del servidor.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const limpiarFormulario = () => {
    const ahora = new Date();
    setTitulo('');
    setContenido('');
    setTipoAviso(isAdmin ? 'General' : 'Especifico');
    setIdCurso('');
    setFechaInicioDate(toLocalDateStr(ahora));
    setFechaInicioTime(toLocalTimeStr(ahora));
    setFechaFinDate('');
    setFechaFinTime('23:59');
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!fechaInicioDate) {
      setError('Debe indicar la fecha de inicio de publicación.');
      return;
    }

    const inicioLocal = new Date(`${fechaInicioDate}T${fechaInicioTime || '00:00'}:00`);
    let finIso = null;

    if (fechaFinDate) {
      const finLocal = new Date(`${fechaFinDate}T${fechaFinTime || '23:59'}:00`);
      if (finLocal < inicioLocal) {
        setError('La fecha y hora de fin no puede ser anterior a la fecha de inicio.');
        return;
      }
      finIso = finLocal.toISOString();
    }

    const payload = {
      titulo,
      contenido,
      tipo_aviso: tipoAviso,
      id_curso: tipoAviso === 'Especifico' && idCurso ? parseInt(idCurso, 10) : null,
      fecha_inicio: inicioLocal.toISOString(),
      fecha_fin: finIso,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        await client.patch(`/avisos/${editingId}/`, payload);
        setSuccess('Aviso actualizado correctamente.');
      } else {
        await client.post('/avisos/', payload);
        setSuccess('Aviso publicado con éxito.');
      }
      limpiarFormulario();
      await cargarDatos();
    } catch (err) {
      const msg =
        err.response?.data?.fecha_fin?.[0] ||
        err.response?.data?.tipo_aviso?.[0] ||
        err.response?.data?.id_curso?.[0] ||
        err.response?.data?.detail ||
        'Error al procesar el aviso.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditar = (aviso) => {
    setEditingId(aviso.id_aviso);
    setTitulo(aviso.titulo);
    setContenido(aviso.contenido);
    setTipoAviso(aviso.tipo_aviso);
    setIdCurso(aviso.id_curso ? String(aviso.id_curso) : '');

    const dInicio = new Date(aviso.fecha_inicio || aviso.fecha_publicacion);
    if (!isNaN(dInicio.getTime())) {
      setFechaInicioDate(toLocalDateStr(dInicio));
      setFechaInicioTime(toLocalTimeStr(dInicio));
    }

    if (aviso.fecha_fin) {
      const dFin = new Date(aviso.fecha_fin);
      if (!isNaN(dFin.getTime())) {
        setFechaFinDate(toLocalDateStr(dFin));
        setFechaFinTime(toLocalTimeStr(dFin));
      }
    } else {
      setFechaFinDate('');
      setFechaFinTime('23:59');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleEstado = async (aviso) => {
    try {
      await client.patch(`/avisos/${aviso.id_aviso}/`, {
        estado_activo: !aviso.estado_activo,
      });
      setAvisos((prev) =>
        prev.map((a) =>
          a.id_aviso === aviso.id_aviso
            ? { ...a, estado_activo: !a.estado_activo }
            : a
        )
      );
    } catch {
      setError('No se pudo modificar el estado del aviso.');
    }
  };

  const esExpirado = (av) => {
    if (typeof av.esta_expirado === 'boolean') return av.esta_expirado;
    return Boolean(av.fecha_fin && new Date(av.fecha_fin) < new Date());
  };

  const esProgramado = (av) => {
    if (typeof av.esta_programado === 'boolean') return av.esta_programado;
    return Boolean(av.fecha_inicio && new Date(av.fecha_inicio) > new Date());
  };

  const avisosVigentes = avisos.filter((av) => !esExpirado(av));
  const avisosExpirados = avisos.filter((av) => esExpirado(av));
  const listaVisible = tabLista === 'expirados' ? avisosExpirados : avisosVigentes;

  return (
    <div className="page-container">
      <h1 className="page-title">Gestión de Avisos</h1>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {/* Formulario de Emisión / Edición */}
      <section className={`card ${styles.formCard}`}>
        <h2 className="page-subtitle">
          {editingId ? 'Editar Aviso' : 'Nuevo Aviso'}
        </h2>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="titulo">Título</label>
            <input
              id="titulo"
              type="text"
              className="form-input"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ej: Actividades de inicio del año lectivo"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="contenido">Contenido</label>
            <textarea
              id="contenido"
              className="form-input"
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              placeholder="Escriba el comunicado oficial..."
              rows={4}
              required
            />
          </div>

          <div className={styles.twoCols}>
            <div className="form-group">
              <label className="form-label" htmlFor="tipoAviso">Alcance</label>
              <select
                id="tipoAviso"
                className="form-input"
                value={tipoAviso}
                onChange={(e) => {
                  setTipoAviso(e.target.value);
                  if (e.target.value === 'General') setIdCurso('');
                }}
              >
                {isAdmin && <option value="General">General (Institucional)</option>}
                <option value="Especifico">Específico por Curso</option>
              </select>
            </div>

            {tipoAviso === 'Especifico' && (
              <div className="form-group">
                <label className="form-label" htmlFor="idCurso">Curso Asignado</label>
                <select
                  id="idCurso"
                  className="form-input"
                  value={idCurso}
                  onChange={(e) => setIdCurso(e.target.value)}
                  required={tipoAviso === 'Especifico'}
                >
                  <option value="">Seleccione curso...</option>
                  {cursos.map((c) => (
                    <option key={c.id_curso} value={c.id_curso}>
                      {c.grado_curso} "{c.seccion}" — {c.turno}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Fechas y horas de publicación y vencimiento */}
          <div className={styles.twoCols}>
            <div className="form-group">
              <label className="form-label" htmlFor="fechaInicioDate">Inicio de Publicación</label>
              <div className={styles.dateTimeRow}>
                <input
                  id="fechaInicioDate"
                  type="date"
                  className="form-input"
                  value={fechaInicioDate}
                  onChange={(e) => setFechaInicioDate(e.target.value)}
                  required
                />
                <input
                  id="fechaInicioTime"
                  aria-label="Hora de inicio"
                  type="time"
                  className="form-input"
                  value={fechaInicioTime}
                  onChange={(e) => setFechaInicioTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <div className={styles.labelRow}>
                <label className="form-label" htmlFor="fechaFinDate" style={{ marginBottom: 0 }}>
                  Fin de Vigencia (Opcional)
                </label>
                {fechaFinDate && (
                  <button
                    type="button"
                    className={styles.clearDateBtn}
                    onClick={() => {
                      setFechaFinDate('');
                      setFechaFinTime('23:59');
                    }}
                  >
                    Sin vencimiento
                  </button>
                )}
              </div>
              <div className={styles.dateTimeRow}>
                <input
                  id="fechaFinDate"
                  type="date"
                  className="form-input"
                  value={fechaFinDate}
                  onChange={(e) => {
                    const val = e.target.value;
                    setFechaFinDate(val);
                    if (val && !fechaFinTime) setFechaFinTime('23:59');
                  }}
                />
                <input
                  id="fechaFinTime"
                  aria-label="Hora de fin"
                  type="time"
                  className="form-input"
                  value={fechaFinTime}
                  onChange={(e) => {
                    setFechaFinTime(e.target.value);
                    if (!fechaFinDate) {
                      setFechaFinDate(fechaInicioDate || toLocalDateStr(new Date()));
                    }
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
              {submitting ? <span className="spinner" /> : editingId ? 'Guardar Cambios' : 'Publicar'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={limpiarFormulario}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Paneles Vigentes vs Expirados */}
      <section className="mt-6">
        <div className="tabs">
          <button
            type="button"
            className={`tab ${tabLista === 'vigentes' ? 'active' : ''}`}
            onClick={() => setTabLista('vigentes')}
          >
            Avisos Vigentes ({avisosVigentes.length})
          </button>
          <button
            type="button"
            className={`tab ${tabLista === 'expirados' ? 'active' : ''}`}
            onClick={() => setTabLista('expirados')}
          >
            Avisos Expirados ({avisosExpirados.length})
          </button>
        </div>

        {loading ? (
          <LoadingSpinner />
        ) : listaVisible.length === 0 ? (
          <div className="empty-state">
            <p>
              {tabLista === 'expirados'
                ? 'No hay avisos expirados.'
                : 'No hay avisos vigentes o programados.'}
            </p>
          </div>
        ) : (
          <div className={styles.tableCard}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Vigencia</th>
                  <th>Tipo</th>
                  <th>Título</th>
                  <th>Alcance</th>
                  <th>Estado</th>
                  <th style={{ textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {listaVisible.map((av) => {
                  const expirado = esExpirado(av);
                  const programado = !expirado && esProgramado(av);
                  return (
                    <tr
                      key={av.id_aviso}
                      className={!av.estado_activo || expirado ? styles.rowInactiva : ''}
                    >
                      <td className="text-xs text-muted">
                        <div>Inicio: {formatFechaHora(av.fecha_inicio || av.fecha_publicacion)}</div>
                        <div>Fin: {av.fecha_fin ? formatFechaHora(av.fecha_fin) : 'Sin vencimiento'}</div>
                      </td>
                      <td>
                        <span className={`badge ${av.tipo_aviso === 'General' ? 'badge-primary' : 'badge-success'}`}>
                          {av.tipo_aviso}
                        </span>
                      </td>
                      <td className={styles.cellTitulo}>
                        <strong>{av.titulo}</strong>
                      </td>
                      <td className="text-sm">
                        {av.tipo_aviso === 'General' ? 'Institucional' : av.curso_nombre || `Curso #${av.id_curso}`}
                      </td>
                      <td>
                        {expirado ? (
                          <span className="badge badge-danger">Expirado</span>
                        ) : !av.estado_activo ? (
                          <span className="badge badge-danger">Inactivo</span>
                        ) : programado ? (
                          <span className="badge badge-warning">Programado</span>
                        ) : (
                          <span className="badge badge-success">Activo</span>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleEditar(av)}
                          >
                            {expirado ? 'Reprogramar' : 'Editar'}
                          </button>
                          {!expirado && (
                            <button
                              type="button"
                              className={`btn btn-sm ${av.estado_activo ? 'btn-danger' : 'btn-success'}`}
                              onClick={() => handleToggleEstado(av)}
                            >
                              {av.estado_activo ? 'Desactivar' : 'Activar'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
