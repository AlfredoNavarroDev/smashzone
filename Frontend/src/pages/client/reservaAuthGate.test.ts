import { describe, it, expect } from 'vitest'
import { resolverDestinoReservar } from './reservaAuthGate'

describe('resolverDestinoReservar', () => {
  it('manda a login cuando no hay sesión real', () => {
    expect(resolverDestinoReservar(false)).toBe('login')
  })

  it('deja avanzar a reservar cuando hay sesión real', () => {
    expect(resolverDestinoReservar(true)).toBe('reservar')
  })
})
