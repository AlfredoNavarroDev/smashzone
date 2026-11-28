import { describe, expect, it } from 'vitest'
import { obtenerUsuario } from './admin'

describe('obtenerUsuario', () => {
  it('devuelve el usuario con el id dado', async () => {
    const usuario = await obtenerUsuario('usr-staff-002')

    expect(usuario.id).toBe('usr-staff-002')
    expect(usuario.email).toBe('staff@smashzone.pe')
  })

  it('lanza un error si el id no existe', async () => {
    await expect(obtenerUsuario('no-existe')).rejects.toThrow()
  })
})
