import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarReservas, cambiarEstadoReserva } from '../../api/reservas';
import { procesarPago } from '../../api/pagos';
import type { ReservaDetalleDTO, UsuarioDTO } from '../../types/api.types';
import { tokenStorage } from '../../api/http';
import { useAuth } from '../../context/useAuth';
import './DashboardNegocio.css';

export default function AdminSesiones() {
  const { usuario } = useAuth();
  const [reservas, setReservas] = useState<ReservaDetalleDTO[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const token = tokenStorage.get();
  const currentUser: UsuarioDTO | null = usuario
    ? {
        id: usuario.id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        telefono: usuario.telefono ?? '',
        documentoIdentidad: usuario.documentoIdentidad ?? '',
        rol: usuario.rol,
        activo: usuario.activo,
        fechaRegistro: usuario.fechaRegistro ?? new Date().toISOString(),
      }
    : null;

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      if (!currentUser || !token) throw new Error('Inicia sesión para ver las reservas.');
      const data = await listarReservas(currentUser, undefined, token);
      setReservas(data);
    } catch (err) {
      setReservas([]);
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las reservas.');
    } finally {
      setCargando(false);
    }
  };

  const ejecutar = async (operacion: () => Promise<unknown>) => {
    setError('');
    try {
      await operacion();
      await cargar();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la reserva.');
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  return (
    <div className="negocio-mosaic" style={{ padding: '1.5rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <span className="section-index-tag" style={{ color: 'var(--accent-volt)', letterSpacing: '0.12em', fontSize: '0.78rem' }}>
            // OPERACIONES DE PISTA & STAFF
          </span>
          <h1 style={{ margin: '0.3rem 0 0', fontFamily: 'var(--font-display)', fontSize: '2rem', color: '#fff' }}>
            CONTROL DE BÓVEDAS EN VIVO
          </h1>
        </div>
        <button
          type="button"
          onClick={cargar}
          className="btn-keltic-outline"
          style={{ padding: '0.45rem 1rem', fontSize: '0.8rem' }}
        >
          {cargando ? 'Actualizando…' : 'Refrescar Sesiones'}
        </button>
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}

      <div className="keltic-table-wrap" style={{ background: 'rgba(15, 15, 18, 0.85)', border: '1px solid var(--border-hairline)', borderRadius: 4, padding: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <strong style={{ fontSize: '0.9rem', color: '#eee' }}>SESIONES ACTIVAS EN TIEMPO REAL</strong>
          <span className="keltic-badge badge-rage">{reservas.length} RESERVAS REGISTRADAS</span>
        </div>
        <table className="keltic-table">
          <thead>
            <tr>
              <th>Cliente & Contacto</th>
              <th>Cámara & Paquete</th>
              <th>Horario</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Acciones de Operador</th>
            </tr>
          </thead>
          <tbody>
            {reservas.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={`/admin/usuarios/${r.idCliente}`} style={{ color: '#fff', fontWeight: 700, textDecoration: 'none' }}>
                    {r.nombreCliente}
                  </Link>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                    #{r.id.slice(0, 8)}
                  </div>
                </td>
                <td>
                  <strong>{r.nombreSala}</strong>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-volt)' }}>{r.nombrePaquete}</div>
                </td>
                <td style={{ fontFamily: 'var(--font-mono)' }}>
                  {new Date(r.fechaHoraInicio).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </td>
                <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-volt)', fontWeight: 700 }}>
                  S/ {r.montoTotal.toFixed(2)}
                </td>
                <td>
                  <span className="keltic-badge badge-volt">{r.estado}</span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    {r.estado === 'Pendiente' && (
                      <button
                        type="button"
                        className="btn-keltic-primary"
                        style={{ padding: '0.3rem 0.7rem', fontSize: '0.72rem' }}
                        onClick={() => void ejecutar(async () => {
                          if (!currentUser || !token) return;
                          await procesarPago(
                            { idReserva: r.id, idMetodoPago: 3, exitoso: true },
                            currentUser,
                            token
                          );
                        })}
                      >
                        Cobrar Caja
                      </button>
                    )}
                    {r.estado === 'Confirmada' && (
                      <button
                        type="button"
                        className="btn-keltic-primary"
                        style={{ padding: '0.3rem 0.7rem', fontSize: '0.72rem' }}
                        onClick={() => void ejecutar(async () => {
                          if (!currentUser || !token) return;
                          await cambiarEstadoReserva(r.id, 'EnProceso', currentUser, token);
                        })}
                      >
                        Iniciar Sala
                      </button>
                    )}
                    {r.estado === 'EnProceso' && (
                      <button
                        type="button"
                        className="btn-keltic-primary"
                        style={{
                          padding: '0.3rem 0.7rem',
                          fontSize: '0.72rem',
                          background: 'var(--accent-volt)',
                          color: '#000',
                        }}
                        onClick={() => void ejecutar(async () => {
                          if (!currentUser || !token) return;
                          await cambiarEstadoReserva(r.id, 'Completada', currentUser, token);
                        })}
                      >
                        Finalizar
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
