import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { RolNombre } from '../api/types'
import { useAuth } from '../context/useAuth'
import { rutaInicioPorRol } from './rutas'

/** Exige sesión iniciada; si no, redirige a /login recordando la ruta pedida. */
export function RequireAuth() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Envía la ruta raíz a la pantalla útil para cada rol. */
export function RedirectByRole() {
  const { usuario } = useAuth()
  return <Navigate to={rutaInicioPorRol(usuario?.rol)} replace />
}

/** Exige uno de los roles indicados; si no lo tiene, vuelve a la pantalla de inicio de su rol. */
export function RequireRole({ roles }: { roles: RolNombre[] }) {
  const { hasRole, usuario } = useAuth()
  if (!hasRole(...roles)) return <Navigate to={rutaInicioPorRol(usuario?.rol)} replace />
  return <Outlet />
}
