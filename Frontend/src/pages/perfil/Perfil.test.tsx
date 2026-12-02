import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../../context/authContext'
import type { Usuario } from '../../api/types'
import * as authApi from '../../api/auth'
import Perfil from './Perfil'

vi.mock('../../api/auth')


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
        <Perfil embedded />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('Perfil - cerrar sesión', () => {
  it('cierra la sesión al hacer clic en el botón visible', async () => {
    const user = userEvent.setup()
    const logout = vi.fn()
    renderPerfil(logout)

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(logout).toHaveBeenCalledTimes(1)
  })
})

describe('Perfil - cambiar contraseña', () => {
  it('rechaza una contraseña nueva sin mayúscula antes de llamar a la API', async () => {
    const user = userEvent.setup()
    renderPerfil()

    await user.click(screen.getByRole('button', { name: /Contraseña/ }))
    await user.type(screen.getByLabelText('Contraseña actual'), 'actual123')
    await user.type(screen.getByLabelText('Contraseña nueva'), 'nuevaclave1')
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }))

    expect(await screen.findByRole('status')).toHaveTextContent('La contraseña debe incluir una mayúscula.')
    expect(authApi.cambiarPassword).not.toHaveBeenCalled()
  })
})

describe('Perfil - accesos del Staff', () => {
  const staff: Usuario = { ...cliente, id: 'usr-staff-002', nombre: 'Sofía', rol: 'Staff' }

  function renderPerfilStaff() {
    return render(
      <AuthContext.Provider value={{ ...ctx(), usuario: staff, login: async () => staff }}>
        <MemoryRouter initialEntries={['/perfil']}>
          <Routes>
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/admin/sesiones" element={<p>gestion de reservas</p>} />
            <Route path="/" element={<p>landing</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )
  }

  it('lleva al Staff a su gestión de reservas', async () => {
    const user = userEvent.setup()
    renderPerfilStaff()
    await user.click(screen.getByRole('button', { name: /Ir a gestión de reservas/ }))
    expect(await screen.findByText('gestion de reservas')).toBeInTheDocument()
  })

  it('lleva al Staff a la landing', async () => {
    const user = userEvent.setup()
    renderPerfilStaff()
    await user.click(screen.getByRole('button', { name: /Ir a la landing/ }))
    expect(await screen.findByText('landing')).toBeInTheDocument()
  })

  it('el Cliente no ve los accesos del panel', () => {
    renderPerfil()
    expect(screen.queryByRole('button', { name: /Ir a gestión de reservas/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /Ir a la landing/ })).toBeNull()
  })
})

describe('Perfil flotante', () => {
  it('redirige la ruta directa del cliente a la landing', async () => {
    render(
      <AuthContext.Provider value={ctx()}>
        <MemoryRouter initialEntries={['/perfil']}>
          <Routes>
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/" element={<p>Landing con perfil flotante</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(await screen.findByText('Landing con perfil flotante')).toBeInTheDocument()
  })

  it('muestra el perfil sin montar un segundo fondo animado', () => {
    const { container } = renderPerfil()
    expect(screen.getByRole('heading', { name: 'Ana García' })).toBeInTheDocument()
    expect(container.querySelector('.perfil-background')).toBeNull()
    expect(container.querySelector('.perfil-navigation image[href*="client-warm"]')).toBeNull()
    expect(container.querySelector('.perfil-shard image[href*="client-warm"]')).not.toBeNull()
  })
})
