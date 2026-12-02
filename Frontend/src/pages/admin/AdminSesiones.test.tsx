import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as reservasApi from '../../api/reservas'
import { AuthContext, type AuthContextValue } from '../../context/authContext'
import type { Usuario } from '../../api/types'
import { tokenStorage } from '../../api/http'
import AdminSesiones from './AdminSesiones'

vi.mock('../../api/reservas')
vi.mock('../../api/pagos')

const admin: Usuario = {
  id: 'admin-1', nombre: 'Admin', apellido: 'Uno', email: 'admin@x.com', telefono: null,
  documentoIdentidad: null, rol: 'Admin', activo: true, fechaRegistro: null,
}

function ctx(): AuthContextValue {
  return {
    usuario: admin,
    isAuthenticated: true,
    login: async () => admin,
    logout: () => {},
    setUsuario: () => {},
    hasRole: () => true,
  }
}

describe('AdminSesiones', () => {
  it('muestra el email y teléfono del cliente en la columna Cliente & Contacto', async () => {
    tokenStorage.set('test-token')
    vi.mocked(reservasApi.listarReservas).mockResolvedValue([
      {
        id: 'res-1',
        idCliente: 'usr-client-003',
        nombreCliente: 'Ana García',
        emailCliente: 'ana@x.com',
        telefonoCliente: '999888777',
        idSala: 1,
        nombreSala: 'Sala X',
        idPaquete: 1,
        nombrePaquete: 'Paquete X',
        fechaHoraInicio: new Date().toISOString(),
        fechaHoraFin: new Date().toISOString(),
        numParticipantes: 2,
        estado: 'Pendiente',
        montoPaquete: 100,
        montoExtras: 0,
        montoTotal: 100,
        notasEspeciales: null,
        fechaCreacion: new Date().toISOString(),
        extras: [],
      },
    ])

    render(
      <AuthContext.Provider value={ctx()}>
        <MemoryRouter>
          <AdminSesiones />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    await screen.findByRole('link', { name: 'Ana García' })
    expect(screen.getByText('ana@x.com')).toBeInTheDocument()
    expect(screen.getByText('999888777')).toBeInTheDocument()
  })

  it('enlaza el nombre del cliente a su ficha en el directorio de usuarios', async () => {
    tokenStorage.set('test-token')
    vi.mocked(reservasApi.listarReservas).mockResolvedValue([
      {
        id: 'res-1',
        idCliente: 'usr-client-003',
        nombreCliente: 'Ana García',
        idSala: 1,
        nombreSala: 'Sala X',
        idPaquete: 1,
        nombrePaquete: 'Paquete X',
        fechaHoraInicio: new Date().toISOString(),
        fechaHoraFin: new Date().toISOString(),
        numParticipantes: 2,
        estado: 'Pendiente',
        montoPaquete: 100,
        montoExtras: 0,
        montoTotal: 100,
        notasEspeciales: null,
        fechaCreacion: new Date().toISOString(),
        extras: [],
      },
    ])

    render(
      <AuthContext.Provider value={ctx()}>
        <MemoryRouter>
          <AdminSesiones />
        </MemoryRouter>
      </AuthContext.Provider>
    )

    const link = await screen.findByRole('link', { name: 'Ana García' })
    expect(link).toHaveAttribute('href', '/admin/usuarios/usr-client-003')
  })
})
