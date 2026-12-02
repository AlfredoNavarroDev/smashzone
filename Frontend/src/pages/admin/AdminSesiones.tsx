import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listarReservas, cambiarEstadoReserva } from '../../api/reservas';
import { procesarPago } from '../../api/pagos';
import type { ReservaDetalleDTO, UsuarioDTO } from '../../types/api.types';
import { tokenStorage } from '../../api/http';
import { useAuth } from '../../context/useAuth';
import './AdminSesiones.css';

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
    <section className="admin-reservations">
      <div className="admin-reservations-header">
        <div>
          <span className="section-index-tag">
            OPERACIONES
          </span>
          <h1>
            Gestión de reservas
          </h1>
        </div>
        <button
          type="button"
          onClick={cargar}
          className="admin-reservations-refresh"
        >
          {cargando ? 'Actualizando…' : 'Refrescar reservas'}
        </button>
      </div>

      {error && <p role="alert" className="form-error">{error}</p>}

      <div className="admin-reservations-panel">
        <div className="admin-reservations-panel-heading">
          <strong>Reservas registradas</strong>
          <span>{reservas.length} {reservas.length === 1 ? 'reserva' : 'reservas'}</span>
        </div>
        <div className="admin-reservations-table-wrap"><table className="keltic-table">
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
            {!cargando && !error && reservas.length === 0 && (
              <tr><td colSpan={6}>Aún no hay reservas registradas.</td></tr>
            )}
            {reservas.map((r) => (
              <tr key={r.id}>
                <td>
                  <Link to={`/admin/usuarios/${r.idCliente}`}>
                    {r.nombreCliente}
                  </Link>
                  {r.emailCliente && <div className="admin-reservations-contact">{r.emailCliente}</div>}
                  {r.telefonoCliente && <div className="admin-reservations-contact">{r.telefonoCliente}</div>}
                  <div className="admin-reservations-id">
                    #{r.id.slice(0, 8)}
                  </div>
                </td>
                <td>
                  <strong>{r.nombreSala}</strong>
                  <div className="admin-reservations-package">{r.nombrePaquete}</div>
                </td>
                <td className="admin-reservations-mono">
                  {new Date(r.fechaHoraInicio).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </td>
                <td className="admin-reservations-amount">
                  S/ {r.montoTotal.toFixed(2)}
                </td>
                <td>
                  <span className="admin-reservations-status">{r.estado}</span>
                </td>
                <td>
                  <div className="admin-reservations-actions">
                    {r.estado === 'Pendiente' && (
                      <button
                        type="button"
                        className="admin-reservations-action"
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
                        className="admin-reservations-action"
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
                        className="admin-reservations-action"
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
        </table></div>
      </div>
    </section>
  );
}
