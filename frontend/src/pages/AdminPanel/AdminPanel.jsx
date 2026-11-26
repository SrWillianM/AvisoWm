import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import LoadingSpinner from '../../components/LoadingSpinner';
import BadgeRol from '../../components/BadgeRol';
import styles from './AdminPanel.module.css';

export default function AdminPanel() {
  const [tabActiva, setTabActiva] = useState('usuarios'); // 'usuarios' | 'cursos'
  const [usuariosActivos, setUsuariosActivos] = useState([]);
  const [usuariosEliminados, setUsuariosEliminados] = useState([]);
  const [verEliminados, setVerEliminados] = useState(false);
  const [cursos, setCursos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  // Form nuevo usuario
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [cedula, setCedula] = useState('');
  const [correo, setCorreo] = useState('');
  const [rol, setRol] = useState('Padre');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);

  // Form nuevo curso
  const [gradoCurso, setGradoCurso] = useState('');
  const [seccion, setSeccion] = useState('A');
  const [turno, setTurno] = useState('Mañana');
  const [nivelEducativo, setNivelEducativo] = useState('EEB');
  const [showCursoForm, setShowCursoForm] = useState(false);

  const cargarDatos = async () => {
    try {
      setLoading(true);
      const [uActRes, uElimRes, cRes] = await Promise.all([
        client.get('/usuarios/?is_active=true'),
        client.get('/usuarios/?is_active=false'),
        client.get('/cursos/'),
      ]);
      const activos = uActRes.data.results || uActRes.data || [];
      const eliminados = uElimRes.data.results || uElimRes.data || [];
      setUsuariosActivos(Array.isArray(activos) ? activos : []);
      setUsuariosEliminados(Array.isArray(eliminados) ? eliminados : []);
      const cursosData = cRes.data.results || cRes.data || [];
      setCursos(Array.isArray(cursosData) ? cursosData : []);
    } catch {
      setFeedback({ text: 'Error al sincronizar con el backend.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const resetUserForm = () => {
    setNombreCompleto('');
    setCedula('');
    setCorreo('');
    setRol('Padre');
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
  };

  const handleCrearUsuario = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      setFeedback({ text: 'La contraseña debe tener al menos 6 caracteres.', type: 'error' });
      return;
    }
    if (password !== confirmPassword) {
      setFeedback({ text: 'Las contraseñas no coinciden.', type: 'error' });
      return;
    }
    try {
      const { data } = await client.post('/usuarios/', {
        nombre_completo: nombreCompleto,
        cedula,
        correo: correo || null,
        rol,
        password,
      });
      setUsuariosActivos((prev) => [data, ...prev]);
      setVerEliminados(false);
      setFeedback({ text: `Usuario ${data.nombre_completo} creado con éxito.`, type: 'success' });
      setShowUserForm(false);
      resetUserForm();
    } catch (err) {
      const msg =
        err.response?.data?.cedula?.[0] ||
        err.response?.data?.correo?.[0] ||
        err.response?.data?.password?.[0] ||
        err.response?.data?.detail ||
        'Error al crear usuario.';
      setFeedback({ text: msg, type: 'error' });
    }
  };

  const handleCrearCurso = async (e) => {
    e.preventDefault();
    try {
      const { data } = await client.post('/cursos/', {
        grado_curso: gradoCurso,
        seccion,
        turno,
        nivel_educativo: nivelEducativo,
      });
      setCursos((prev) => [...prev, data]);
      setFeedback({ text: `Curso "${data.grado_curso} ${data.seccion}" registrado.`, type: 'success' });
      setShowCursoForm(false);
      setGradoCurso('');
      setSeccion('A');
      setTurno('Mañana');
      setNivelEducativo('EEB');
    } catch {
      setFeedback({ text: 'Error al dar de alta el curso.', type: 'error' });
    }
  };

  const handleEliminarUsuario = async (idUsuario, nombre) => {
    if (!window.confirm(`¿Seguro que desea dar de baja al usuario ${nombre}? Sus datos e historial se conservarán.`)) return;
    try {
      await client.delete(`/usuarios/${idUsuario}/`);
      const usuarioEliminado = usuariosActivos.find((u) => u.id_usuario === idUsuario);
      setUsuariosActivos((prev) => prev.filter((u) => u.id_usuario !== idUsuario));
      if (usuarioEliminado) {
        setUsuariosEliminados((prev) => [{ ...usuarioEliminado, is_active: false }, ...prev]);
      }
      setFeedback({ text: `Usuario ${nombre} dado de baja.`, type: 'success' });
    } catch (err) {
      setFeedback({
        text: err.response?.data?.detail || 'No se pudo dar de baja al usuario.',
        type: 'error',
      });
    }
  };

  const handleRestaurarUsuario = async (idUsuario, nombre) => {
    try {
      const { data } = await client.patch(`/usuarios/${idUsuario}/`, { is_active: true });
      setUsuariosEliminados((prev) => prev.filter((u) => u.id_usuario !== idUsuario));
      setUsuariosActivos((prev) => [data, ...prev]);
      setFeedback({ text: `Usuario ${nombre} restaurado con éxito.`, type: 'success' });
    } catch (err) {
      setFeedback({
        text: err.response?.data?.detail || 'No se pudo restaurar al usuario.',
        type: 'error',
      });
    }
  };

  const listaUsuariosVisible = verEliminados ? usuariosEliminados : usuariosActivos;

  return (
    <div className="page-container">
      <h1 className="page-title">Panel de Administración</h1>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {/* Tabs Usuarios vs Cursos */}
      <div className="tabs">
        <button
          className={`tab ${tabActiva === 'usuarios' ? 'active' : ''}`}
          onClick={() => setTabActiva('usuarios')}
        >
          Usuarios & Roles ({usuariosActivos.length})
        </button>
        <button
          className={`tab ${tabActiva === 'cursos' ? 'active' : ''}`}
          onClick={() => setTabActiva('cursos')}
        >
          Catálogo Cursos ({cursos.length})
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : tabActiva === 'usuarios' ? (
        /* PESTAÑA 1: GESTIÓN DE USUARIOS */
        <section>
          <div className={styles.sectionHeader}>
            <h2 className="page-subtitle" style={{ margin: 0 }}>
              {verEliminados ? 'Usuarios Dados de Baja' : 'Cuentas de Usuarios Activas'}
            </h2>
            <div className={styles.headerActions}>
              <button
                type="button"
                className={`btn btn-sm ${verEliminados ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => {
                  setVerEliminados((prev) => !prev);
                  setShowUserForm(false);
                }}
              >
                {verEliminados
                  ? `Ver activos (${usuariosActivos.length})`
                  : `Ver eliminados (${usuariosEliminados.length})`}
              </button>
              {!verEliminados && (
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    if (showUserForm) {
                      setShowUserForm(false);
                      resetUserForm();
                    } else {
                      setShowUserForm(true);
                    }
                  }}
                >
                  {showUserForm ? 'Cancelar' : '+ Registrar Usuario'}
                </button>
              )}
            </div>
          </div>

          {showUserForm && (
            <form onSubmit={handleCrearUsuario} className={`card ${styles.formCard}`}>
              <h3 className="text-sm font-semibold mb-4">Alta de Usuario (RBAC)</h3>
              <div className={styles.grid2}>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-name">Nombre Completo</label>
                  <input
                    id="new-user-name"
                    className="form-input"
                    value={nombreCompleto}
                    onChange={(e) => setNombreCompleto(e.target.value)}
                    placeholder="Ej: Lic. Pedro Danieli"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-cedula">Cédula de Identidad (Login)</label>
                  <input
                    id="new-user-cedula"
                    className="form-input"
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                    placeholder="Ej: 4567890"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-email">Correo Electrónico (Opcional)</label>
                  <input
                    id="new-user-email"
                    type="email"
                    className="form-input"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="Ej: usuario@colegio.edu.py"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-rol">Rol del Sistema</label>
                  <select
                    id="new-user-rol"
                    className="form-input"
                    value={rol}
                    onChange={(e) => setRol(e.target.value)}
                  >
                    <option value="Padre">Padre / Tutor</option>
                    <option value="Profesor">Profesor</option>
                    <option value="Administrador">Administrador</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-password">Contraseña Inicial (PBKDF2 SHA-256)</label>
                  <input
                    id="new-user-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    minLength={6}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-user-confirm-password">Confirmar Contraseña</label>
                  <input
                    id="new-user-confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    className="form-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la contraseña"
                    minLength={6}
                    required
                  />
                  {confirmPassword && password !== confirmPassword && (
                    <p className="form-error">Las contraseñas no coinciden.</p>
                  )}
                  {confirmPassword && password === confirmPassword && password.length >= 6 && (
                    <p className={styles.passwordMatch}>Las contraseñas coinciden.</p>
                  )}
                </div>
              </div>
              <div className={styles.passwordToggleRow}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                  {showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                </button>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary btn-sm">Guardar Usuario</button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setShowUserForm(false);
                    resetUserForm();
                  }}
                >
                  Cerrar
                </button>
              </div>
            </form>
          )}

          {listaUsuariosVisible.length === 0 ? (
            <div className="empty-state">
              <p>
                {verEliminados
                  ? 'No hay usuarios dados de baja.'
                  : 'No hay usuarios activos registrados.'}
              </p>
            </div>
          ) : (
            <div className={styles.tableCard}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Nombre Completo</th>
                    <th>Cédula</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Fecha Alta</th>
                    <th style={{ textAlign: 'right' }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {listaUsuariosVisible.map((u) => (
                    <tr key={u.id_usuario} className={verEliminados ? styles.rowInactiva : ''}>
                      <td>
                        <strong>{u.nombre_completo}</strong>
                        {verEliminados && (
                          <div>
                            <span className="badge badge-danger" style={{ marginTop: '4px' }}>
                              Dado de baja
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="text-sm">{u.cedula}</td>
                      <td className="text-sm text-muted">{u.correo || '—'}</td>
                      <td><BadgeRol rol={u.rol} /></td>
                      <td className="text-xs text-muted">
                        {new Date(u.fecha_registro).toLocaleDateString('es-PY')}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {verEliminados ? (
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleRestaurarUsuario(u.id_usuario, u.nombre_completo)}
                          >
                            Restaurar
                          </button>
                        ) : (
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleEliminarUsuario(u.id_usuario, u.nombre_completo)}
                          >
                            Eliminar
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* PESTAÑA 2: CATÁLOGO DE CURSOS Y SECCIONES */
        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="page-subtitle" style={{ margin: 0 }}>Catálogo de Cursos y Secciones</h2>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setShowCursoForm(!showCursoForm)}
            >
              {showCursoForm ? 'Cancelar' : '+ Agregar Curso'}
            </button>
          </div>

          {showCursoForm && (
            <form onSubmit={handleCrearCurso} className={`card ${styles.formCard}`}>
              <h3 className="text-sm font-semibold mb-4">Alta de Curso</h3>
              <div className={styles.grid2}>
                <div className="form-group">
                  <label className="form-label">Grado / Curso</label>
                  <input
                    className="form-input"
                    value={gradoCurso}
                    onChange={(e) => setGradoCurso(e.target.value)}
                    placeholder="Ej: 1.° Año Bachillerato"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sección</label>
                  <input
                    className="form-input"
                    value={seccion}
                    onChange={(e) => setSeccion(e.target.value)}
                    placeholder="Ej: A, B o C"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Turno</label>
                  <select
                    className="form-input"
                    value={turno}
                    onChange={(e) => setTurno(e.target.value)}
                  >
                    <option value="Mañana">Mañana</option>
                    <option value="Tarde">Tarde</option>
                    <option value="Noche">Noche</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Nivel Educativo</label>
                  <select
                    className="form-input"
                    value={nivelEducativo}
                    onChange={(e) => setNivelEducativo(e.target.value)}
                  >
                    <option value="EEB">Educación Escolar Básica (EEB)</option>
                    <option value="EM">Educación Media (EM)</option>
                  </select>
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn btn-primary btn-sm">Guardar Curso</button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowCursoForm(false)}
                >
                  Cerrar
                </button>
              </div>
            </form>
          )}

          <div className={styles.tableCard}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Grado / Curso</th>
                  <th>Sección</th>
                  <th>Turno</th>
                  <th>Nivel Educativo</th>
                </tr>
              </thead>
              <tbody>
                {cursos.map((c) => (
                  <tr key={c.id_curso}>
                    <td className="text-xs text-muted">#{c.id_curso}</td>
                    <td><strong>{c.grado_curso}</strong></td>
                    <td><span className="badge badge-primary">{c.seccion}</span></td>
                    <td className="text-sm">{c.turno}</td>
                    <td className="text-sm">
                      <span className="badge badge-success">
                        {c.nivel_educativo === 'EEB' ? 'Básica' : 'Media'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
