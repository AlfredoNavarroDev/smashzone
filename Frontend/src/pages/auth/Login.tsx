import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/auth'
import { useAuth } from '../../context/useAuth'
import { rutaInicioPorRol } from '../../router/rutas'
import HammerTear from '../../components/ui/HammerTear'
import type { PurchaseReturnState } from '../client/purchaseDraft'
import { validarPasswordSegura } from '../../utils/passwordRules'
import './Login.css'

type AuthMode = 'login' | 'register'

export default function Login({ initialMode = 'login' }: { initialMode?: AuthMode }) {
  const { login, isAuthenticated, usuario } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const purchaseState = location.state as PurchaseReturnState | null
  const clientReturnState: PurchaseReturnState = {
    purchaseStep: purchaseState?.purchaseStep === 'reservar' ? 'reservar' : 'camaras',
    ...(purchaseState?.purchaseDraft ? { purchaseDraft: purchaseState.purchaseDraft } : {}),
  }
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [form, setForm] = useState({ nombre: '', apellido: '', email: '', telefono: '', password: '', confirmar: '' })
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  if (isAuthenticated && usuario) return <Navigate to={usuario.rol === 'Admin' ? '/admin' : usuario.rol === 'Cliente' ? '/' : '/perfil'} state={usuario.rol === 'Cliente' ? clientReturnState : undefined} replace />

  const update = (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }))
  }

  function toggleMode() {
    setError('')
    setMode((current) => current === 'login' ? 'register' : 'login')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (mode === 'register') {
      const errorPassword = validarPasswordSegura(form.password)
      if (errorPassword) {
        setError(errorPassword)
        return
      }
      if (form.password !== form.confirmar) {
        setError('Las contraseñas no coinciden.')
        return
      }
    }
    setCargando(true)
    try {
      if (mode === 'register') {
        await authApi.registro({
          nombre: form.nombre,
          apellido: form.apellido,
          email: form.email,
          password: form.password,
          telefono: form.telefono || undefined,
        })
        await login(form.email, form.password)
        navigate('/', { replace: true, state: clientReturnState })
      } else {
        const user = await login(form.email, form.password)
        const from = (location.state as { from?: string } | null)?.from
        if (user.rol === 'Cliente') {
          navigate('/', { replace: true, state: clientReturnState })
        } else {
          navigate(from ?? rutaInicioPorRol(user.rol), { replace: true })
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : mode === 'register' ? 'No se pudo completar el registro.' : 'No se pudo iniciar sesión.')
    } finally {
      setCargando(false)
    }
  }

  const registering = mode === 'register'

  return (
    <div className="login-scene">
      <Link to="/" className="login-back" aria-label="Volver al inicio">← Inicio</Link>
      <HammerTear />
      <header className="login-brand">
        <img src="/images/icon/image.png" alt="SmashZone" />
      </header>
      <main className="login-content">
        <div className="login-panel">
          <h1>{registering ? 'Crea tu cuenta' : 'Iniciar sesión'}</h1>
          <form onSubmit={onSubmit} className="login-form">
            <div className={`login-expand${registering ? ' is-open' : ''}`} inert={!registering} aria-hidden={!registering}>
              <div className="login-expand-inner">
                <div className="login-grid-2">
                  <label className="login-field">
                    <span>Nombre</span>
                    <input value={form.nombre} onChange={update('nombre')} required={registering} disabled={!registering} maxLength={100} autoComplete="given-name" />
                  </label>
                  <label className="login-field">
                    <span>Apellido</span>
                    <input value={form.apellido} onChange={update('apellido')} required={registering} disabled={!registering} maxLength={100} autoComplete="family-name" />
                  </label>
                </div>
              </div>
            </div>
            <label className="login-field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={update('email')} required autoComplete="email" placeholder="tu@correo.com" />
            </label>
            <div className={`login-expand${registering ? ' is-open' : ''}`} inert={!registering} aria-hidden={!registering}>
              <div className="login-expand-inner">
                <label className="login-field">
                  <span>Teléfono (opcional)</span>
                  <input type="tel" value={form.telefono} onChange={update('telefono')} disabled={!registering} maxLength={20} autoComplete="tel" placeholder="999 888 777" />
                </label>
              </div>
            </div>
            <label className="login-field">
              <span>Contraseña</span>
              <input type="password" value={form.password} onChange={update('password')} required minLength={registering ? 8 : undefined} autoComplete={registering ? 'new-password' : 'current-password'} placeholder={registering ? 'Mínimo 8 caracteres' : 'Tu contraseña'} />
            </label>
            <div className={`login-expand${registering ? ' is-open' : ''}`} inert={!registering} aria-hidden={!registering}>
              <div className="login-expand-inner">
                <label className="login-field">
                  <span>Confirmar contraseña</span>
                  <input type="password" value={form.confirmar} onChange={update('confirmar')} required={registering} disabled={!registering} autoComplete="new-password" placeholder="Repite tu contraseña" />
                </label>
              </div>
            </div>
            {error && <p role="alert" className="login-error">{error}</p>}
            <button className="login-submit" type="submit" disabled={cargando}>
              <span>{cargando ? (registering ? 'Creando…' : 'Ingresando…') : (registering ? 'Crear cuenta' : 'Ingresar')}</span>
            </button>
          </form>
          <p className="login-register-link">
            {registering ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'}{' '}
            <button type="button" onClick={toggleMode} disabled={cargando}>{registering ? 'Inicia sesión' : 'Regístrate'}</button>
          </p>
        </div>
      </main>
    </div>
  )
}
