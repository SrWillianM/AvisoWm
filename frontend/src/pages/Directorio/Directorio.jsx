import React, { useEffect, useState } from 'react';
import client from '../../api/client';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../store/authStore';
import styles from './Directorio.module.css';

export default function Directorio() {
  const { user } = useAuth();
  const isAdmin = user?.rol === 'Administrador';

  const [contactos, setContactos] = useState([]);
  const [loadingContactos, setLoadingContactos] = useState(true);
  const [showFormContacto, setShowFormContacto] = useState(false);
  const [depto, setDepto] = useState('');
  const [encargado, setEncargado] = useState('');
  const [telefono, setTelefono] = useState('');
  const [correo, setCorreo] = useState('');
  const [horario, setHorario] = useState('');
  const [feedback, setFeedback] = useState({ text: '', type: '' });

  const cargarContactos = async () => {
    try {
      setLoadingContactos(true);
      const res = await client.get('/contactos/');
      setContactos(res.data.results || res.data);
    } catch {
      setFeedback({ text: 'Error al cargar contactos.', type: 'error' });
    } finally {
      setLoadingContactos(false);
    }
  };

  useEffect(() => {
    cargarContactos();
  }, []);

  const handleCrearContacto = async (e) => {
    e.preventDefault();
    setFeedback({ text: '', type: '' });
    try {
      const { data } = await client.post('/contactos/', {
        departamento: depto,
        nombre_encargado: encargado,
        telefono,
        correo_contacto: correo || null,
        horario_atencion: horario,
      });
      setContactos((prev) => [...prev, data]);
      setFeedback({ text: 'Contacto institucional agregado con éxito.', type: 'success' });
      setShowFormContacto(false);
      setDepto('');
      setEncargado('');
      setTelefono('');
      setCorreo('');
      setHorario('');
    } catch {
      setFeedback({ text: 'Error al guardar contacto institucional.', type: 'error' });
    }
  };

  return (
    <div className="page-container">
      <div className={styles.headerRow}>
        <h1 className="page-title" style={{ marginBottom: 0 }}>Directorio Institucional</h1>
        {isAdmin && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setShowFormContacto(!showFormContacto)}
          >
            {showFormContacto ? 'Cancelar' : '+ Agregar Contacto'}
          </button>
        )}
      </div>

      {feedback.text && (
        <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-error'}`}>
          {feedback.text}
        </div>
      )}

      {showFormContacto && isAdmin && (
        <form onSubmit={handleCrearContacto} className={`card ${styles.formBox}`}>
          <h2 className="page-subtitle">Nuevo Contacto</h2>
          <div className={styles.grid2}>
            <div className="form-group">
              <label className="form-label" htmlFor="dir-depto">Departamento</label>
              <input
                id="dir-depto"
                className="form-input"
                value={depto}
                onChange={(e) => setDepto(e.target.value)}
                placeholder="Ej: Secretaría Académica"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dir-encargado">Encargado</label>
              <input
                id="dir-encargado"
                className="form-input"
                value={encargado}
                onChange={(e) => setEncargado(e.target.value)}
                placeholder="Ej: Lic. Marta González"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dir-tel">Teléfono</label>
              <input
                id="dir-tel"
                className="form-input"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="Ej: 071-205000"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="dir-correo">Correo (Opcional)</label>
              <input
                id="dir-correo"
                type="email"
                className="form-input"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="Ej: secretaria@colegio.edu.py"
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="dir-horario">Horario de Atención</label>
            <input
              id="dir-horario"
              className="form-input"
              value={horario}
              onChange={(e) => setHorario(e.target.value)}
              placeholder="Ej: Lunes a Viernes 07:00 a 12:00 hs"
              required
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary btn-sm">Guardar</button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowFormContacto(false)}
            >
              Cerrar
            </button>
          </div>
        </form>
      )}

      {loadingContactos ? (
        <LoadingSpinner />
      ) : contactos.length === 0 ? (
        <div className="empty-state">
          <p>No hay contactos registrados.</p>
        </div>
      ) : (
        <div className={styles.cardsGrid}>
          {contactos.map((c) => (
            <article key={c.id_contacto} className={`card ${styles.contactoCard}`}>
              <div className={styles.contactoHeader}>
                <h2 className={styles.contactoDepto}>{c.departamento}</h2>
                <span className="badge badge-primary">Institucional</span>
              </div>
              <p className="text-sm"><strong>Encargado:</strong> {c.nombre_encargado}</p>
              <p className="text-sm"><strong>Teléfono:</strong> <a href={`tel:${c.telefono}`}>{c.telefono}</a></p>
              {c.correo_contacto && (
                <p className="text-sm"><strong>Correo:</strong> <a href={`mailto:${c.correo_contacto}`}>{c.correo_contacto}</a></p>
              )}
              <p className="text-xs text-muted mt-2">{c.horario_atencion}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
