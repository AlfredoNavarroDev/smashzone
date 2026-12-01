import { afterEach, describe, expect, it, vi } from 'vitest'
import { login } from './auth'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('login', () => {
  it('rechaza una contraseña incorrecta en vez de entrar con un usuario demo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ title: 'Credenciales inválidas' }), { status: 401 })
      )
    )

    await expect(login('admin@smashzone.com', 'incorrecta')).rejects.toThrow('Credenciales inválidas')
    expect(localStorage.getItem('smashzone.token')).toBeNull()
  })

  it('falla si el backend no responde, sin crear una sesión demo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(login('cliente@correo.com', 'cualquiera')).rejects.toThrow()
    expect(localStorage.getItem('smashzone.token')).toBeNull()
  })
})
