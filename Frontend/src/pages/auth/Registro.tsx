import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import * as authApi from '../../api/auth'
import { useAuth } from '../../context/useAuth'
import './Login.css'
import HammerTear from '../../components/ui/HammerTear'

export default function Registro() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ nombre: '', apellido: '', email: '', telefono: '', password: '', confirmar: '' })
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)

  const set = (k: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirmar) return setError('Las contraseñas no coinciden.')
    setCargando(true)
    try {
      await authApi.registro({
        nombre: form.nombre, apellido: form.apellido, email: form.email,
        password: form.password, telefono: form.telefono || undefined,
      })
      await login(form.email, form.password)
      navigate('/perfil', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <div className="login-scene">
      <Link to="/" className="login-back" aria-label="Volver al inicio">← Inicio</Link>
      <HammerTear />
      <header className="login-brand">
        <img src="/images/icon/image.png" alt="SmashZone" />
      </header>
      <main className="login-content">
        <div className="login-panel">
          <h1>Crear cuenta</h1>
          <form onSubmit={onSubmit} className="login-form">
            <div className="login-grid-2">
              <label className="login-field">
                <span>Nombre</span>
                <input value={form.nombre} onChange={set('nombre')} required maxLength={100} autoComplete="given-name" />
              </label>
              <label className="login-field">
                <span>Apellido</span>
                <input value={form.apellido} onChange={set('apellido')} required maxLength={100} autoComplete="family-name" />
              </label>
            </div>
            <label className="login-field">
              <span>Email</span>
              <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" placeholder="tu@correo.com" />
            </label>
            <label className="login-field">
              <span>Teléfono (opcional)</span>
              <input value={form.telefono} onChange={set('telefono')} maxLength={20} autoComplete="tel" placeholder="999 888 777" />
            </label>
            <label className="login-field">
              <span>Contraseña</span>
              <input type="password" value={form.password} onChange={set('password')} required minLength={8} autoComplete="new-password" placeholder="Mínimo 8 caracteres" />
            </label>
            <label className="login-field">
              <span>Confirmar contraseña</span>
              <input type="password" value={form.confirmar} onChange={set('confirmar')} required autoComplete="new-password" placeholder="Repite tu contraseña" />
            </label>
            {error && <p role="alert" className="login-error">{error}</p>}
            <button className="login-submit" type="submit" disabled={cargando}><span>{cargando ? 'Creando…' : 'Registrarme'}</span></button>
          </form>
          <p className="login-register-link">¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link></p>
        </div>
      </main>
    </div>
  )
}
