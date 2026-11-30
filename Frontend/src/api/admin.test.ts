import { afterEach, describe, expect, it, vi } from 'vitest'
import { obtenerUsuario } from './admin'

const usuario = { id: 'staff-1', email: 'staff@smashzone.pe' }
afterEach(() => vi.unstubAllGlobals())

describe('obtenerUsuario', () => {
  it('consulta el usuario real por id', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => usuario })
    vi.stubGlobal('fetch', fetchMock)

    expect(await obtenerUsuario('staff-1')).toMatchObject(usuario)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/admin\/usuarios\/staff-1$/)
  })

  it('propaga un 404 sin devolver un usuario de prueba', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({ title: 'No encontrado' }) }))
    await expect(obtenerUsuario('no-existe')).rejects.toThrow('No encontrado')
  })
})
