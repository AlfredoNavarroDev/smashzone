import type { RolNombre } from '../api/types'

/** Pantalla de inicio de cada rol: Admin → panel, Staff → gestión de reservas, Cliente → perfil. */
export function rutaInicioPorRol(rol: RolNombre | null | undefined): string {
  if (rol === 'Admin') return '/admin'
  if (rol === 'Staff') return '/admin/sesiones'
  return '/perfil'
}
