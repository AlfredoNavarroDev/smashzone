export function resolverDestinoReservar(isAuthenticated: boolean): 'reservar' | 'login' {
  return isAuthenticated ? 'reservar' : 'login'
}
