import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as reservasApi from '../../api/reservas'
import { AuthContext, type AuthContextValue } from '../../context/authContext'
import type { Usuario } from '../../api/types'
import Perfil from './Perfil'

vi.mock('../../api/reservas')

const cliente: Usuario = {
  id: 'usr-client-003', nombre: 'Ana', apellido: 'García', email: 'ana@x.com', telefono: null,
  documentoIdentidad: null, rol: 'Cliente', activo: true, fechaRegistro: null,
}

function ctx(logout: AuthContextValue['logout'] = () => {}): AuthContextValue {
  return {
    usuario: cliente,
    isAuthenticated: true,
    login: async () => cliente,
    logout,
    setUsuario: () => {},
    hasRole: () => false,
  }
}

function renderPerfil(logout?: AuthContextValue['logout']) {
  return render(
    <AuthContext.Provider value={ctx(logout)}>
      <MemoryRouter>
        <Perfil />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('Perfil - historial de reservas', () => {
  it('muestra las reservas del cliente al abrir la vista', async () => {
    const user = userEvent.setup()
    vi.mocked(reservasApi.listarReservas).mockResolvedValue([
      {
        id: 'res-1',
        idCliente: cliente.id,
        nombreSala: 'Sala Rage',
        idSala: 1,
        nombrePaquete: 'Paquete Furia',
        idPaquete: 1,
        fechaHoraInicio: '2026-12-01T19:00:00Z',
        fechaHoraFin: '2026-12-01T20:00:00Z',
        numParticipantes: 2,
        estado: 'Confirmada',
        montoPaquete: 100,
        montoExtras: 20,
        montoTotal: 120,
        notasEspeciales: null,
        fechaCreacion: '2026-11-20T10:00:00Z',
        extras: [],
      },
    ])

    renderPerfil()
    await user.click(screen.getByRole('button', { name: 'Mis reservas' }))

    expect(await screen.findByText('Sala Rage')).toBeInTheDocument()
    expect(screen.getByText('Paquete Furia')).toBeInTheDocument()
    expect(screen.getByText('Confirmada')).toBeInTheDocument()
    expect(screen.getByText('S/ 120.00')).toBeInTheDocument()
  })

  it('muestra un mensaje cuando el cliente no tiene reservas', async () => {
    const user = userEvent.setup()
    vi.mocked(reservasApi.listarReservas).mockResolvedValue([])

    renderPerfil()
    await user.click(screen.getByRole('button', { name: 'Mis reservas' }))

    expect(await screen.findByText('Aún no tienes reservas registradas.')).toBeInTheDocument()
  })
})

describe('Perfil - cerrar sesión', () => {
  it('cierra la sesión al hacer clic en el botón visible', async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderPerfil(logout)

    await user.click(screen.getByRole('button', { name: 'Cerrar sesiónSalir de tu cuenta' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})
