import { afterEach, describe, expect, it, vi } from 'vitest'
import { actualizarPaquete } from './paquetes'
import { ApiDomainError } from './engine'

afterEach(() => vi.unstubAllGlobals())

const cambio = {
  nombre: 'RAGE STARTER // SPARK REMIX',
  descripcion: 'Descripción actualizada',
  precio: 99,
  duracionMinutos: 35,
  maxParticipantes: 3,
  cantidadItemsEstandar: 22,
}

describe('actualizarPaquete', () => {
  it('envía la actualización al backend', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ id: 1, ...cambio }) })
    vi.stubGlobal('fetch', fetchMock)

    const actualizado = await actualizarPaquete(1, cambio)
    expect(actualizado.nombre).toBe(cambio.nombre)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/paquetes\/1$/)
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT')
  })

  it('propaga el 404 del backend', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({ detail: 'No existe' }) }))
    await expect(actualizarPaquete(9999, cambio)).rejects.toThrow(ApiDomainError)
  })
})
