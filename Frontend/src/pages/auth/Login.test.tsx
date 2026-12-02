import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as authApi from '../../api/auth'
import { AuthContext, type AuthContextValue } from '../../context/authContext'
import Login from './Login'

function ctx(login: AuthContextValue['login']): AuthContextValue {
  return { usuario: null, isAuthenticated: false, login, logout: () => {}, setUsuario: () => {}, hasRole: () => false }
}

function LandingDestination() {
  const location = useLocation()
  const state = location.state as { purchaseStep?: string; purchaseDraft?: { salaId: number; paqueteId: number; extras: Record<number, number> } } | null
  return <p>landing: {state?.purchaseStep}; sala: {state?.purchaseDraft?.salaId ?? 0}; paquete: {state?.purchaseDraft?.paqueteId ?? 0}; extras: {state?.purchaseDraft?.extras[7] ?? 0}</p>
}

function renderLogin(login: AuthContextValue['login'], purchaseState?: object) {
  return render(
    <AuthContext.Provider value={ctx(login)}>
      <MemoryRouter initialEntries={[{ pathname: '/login', state: purchaseState }]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<LandingDestination />} />
          <Route path="/perfil" element={<p>perfil</p>} />
          <Route path="/admin" element={<p>panel admin</p>} />
          <Route path="/admin/sesiones" element={<p>gestion de reservas</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

const base = { id: '1', nombre: 'A', apellido: 'B', email: 'a@x.com', telefono: null, documentoIdentidad: null, activo: true, fechaRegistro: null }

describe('Login', () => {
  it('muestra el error cuando las credenciales son inválidas', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn().mockRejectedValue(new Error('Credenciales inválidas.')))

    await user.type(screen.getByLabelText('Email'), 'a@x.com')
    await user.type(screen.getByLabelText('Contraseña'), 'mala')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Credenciales inválidas.')
  })

  it('un Admin va al panel de negocio', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn().mockResolvedValue({ ...base, rol: 'Admin' }))

    await user.type(screen.getByLabelText('Email'), 'a@x.com')
    await user.type(screen.getByLabelText('Contraseña'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('panel admin')).toBeInTheDocument()
  })

  it('un Staff va a su gestión de reservas, no a su perfil', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn().mockResolvedValue({ ...base, rol: 'Staff' }))

    await user.type(screen.getByLabelText('Email'), 'a@x.com')
    await user.type(screen.getByLabelText('Contraseña'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('gestion de reservas')).toBeInTheDocument()
  })

  it('un Staff con sesión que abre /login va a su gestión de reservas', () => {
    const staff = { ...base, rol: 'Staff' as const }
    render(
      <AuthContext.Provider value={{ ...ctx(vi.fn()), usuario: staff, isAuthenticated: true }}>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/perfil" element={<p>perfil</p>} />
            <Route path="/admin/sesiones" element={<p>gestion de reservas</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    )

    expect(screen.getByText('gestion de reservas')).toBeInTheDocument()
  })

  it('un Cliente sin selección vuelve a las cámaras de la landing', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn().mockResolvedValue({ ...base, rol: 'Cliente' }))

    await user.type(screen.getByLabelText('Email'), 'a@x.com')
    await user.type(screen.getByLabelText('Contraseña'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText(/landing: camaras/)).toBeInTheDocument()
  })

  it('conserva la selección y abre reservar y pagar después del login', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn().mockResolvedValue({ ...base, rol: 'Cliente' }), {
      purchaseStep: 'reservar',
      purchaseDraft: { salaId: 1, paqueteId: 2, extras: { 7: 1 } },
    })

    await user.type(screen.getByLabelText('Email'), 'a@x.com')
    await user.type(screen.getByLabelText('Contraseña'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('landing: reservar; sala: 1; paquete: 2; extras: 1')).toBeInTheDocument()
  })

  it('despliega el registro en la misma pantalla y permite volver al login', async () => {
    const user = userEvent.setup()
    renderLogin(vi.fn())
    await user.click(screen.getByRole('button', { name: 'Regístrate' }))

    expect(screen.getByRole('heading', { name: 'Crea tu cuenta' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toBeEnabled()
    expect(screen.getByLabelText('Apellido')).toBeEnabled()
    expect(screen.getByLabelText('Teléfono (opcional)')).toBeEnabled()
    expect(screen.getByLabelText('Confirmar contraseña')).toBeEnabled()

    await user.click(screen.getByRole('button', { name: 'Inicia sesión' }))
    expect(screen.getByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre', { selector: 'input' })).toBeDisabled()
  })

  it('registra al cliente e inicia su sesión desde el formulario desplegado', async () => {
    const user = userEvent.setup()
    const registro = vi.spyOn(authApi, 'registro').mockResolvedValue({ ...base, rol: 'Cliente' })
    const login = vi.fn().mockResolvedValue({ ...base, rol: 'Cliente' })
    renderLogin(login)

    await user.click(screen.getByRole('button', { name: 'Regístrate' }))
    await user.type(screen.getByLabelText('Nombre'), 'Ana')
    await user.type(screen.getByLabelText('Apellido'), 'García')
    await user.type(screen.getByLabelText('Email'), 'ana@x.com')
    await user.type(screen.getByLabelText('Contraseña', { selector: 'input' }), 'Password1!')
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Password1!')
    await user.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText(/landing: camaras/)).toBeInTheDocument()
    expect(registro).toHaveBeenCalledWith({ nombre: 'Ana', apellido: 'García', email: 'ana@x.com', password: 'Password1!', telefono: undefined })
    expect(login).toHaveBeenCalledWith('ana@x.com', 'Password1!')
    registro.mockRestore()
  })
})
