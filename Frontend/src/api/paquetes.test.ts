import { describe, expect, it } from 'vitest'
import { actualizarPaquete, listarPaquetes } from './paquetes'
import { ApiDomainError } from './engine'

describe('actualizarPaquete', () => {
  it('actualiza los datos de un paquete existente', async () => {
    const actualizado = await actualizarPaquete(1, {
      nombre: 'RAGE STARTER // SPARK REMIX',
      descripcion: 'Descripción actualizada',
      precio: 99,
      duracionMinutos: 35,
      maxParticipantes: 3,
      cantidadItemsEstandar: 22,
    })

    expect(actualizado.id).toBe(1)
    expect(actualizado.nombre).toBe('RAGE STARTER // SPARK REMIX')
    expect(actualizado.precio).toBe(99)

    const lista = await listarPaquetes()
    expect(lista.find((p) => p.id === 1)?.nombre).toBe('RAGE STARTER // SPARK REMIX')
  })

  it('lanza ApiDomainError si el paquete no existe', async () => {
    await expect(
      actualizarPaquete(9999, {
        nombre: 'No existe',
        precio: 1,
        duracionMinutos: 1,
        maxParticipantes: 1,
        cantidadItemsEstandar: 1,
      })
    ).rejects.toThrow(ApiDomainError)
  })
})
