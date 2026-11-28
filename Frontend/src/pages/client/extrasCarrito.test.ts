import { describe, it, expect } from 'vitest'
import { EXTRAS_CARRITO_INICIAL } from './extrasCarrito'

describe('EXTRAS_CARRITO_INICIAL', () => {
  it('el arsenal extra inicia vacío, sin ítems precargados sin que el cliente los agregue', () => {
    expect(EXTRAS_CARRITO_INICIAL).toEqual({})
  })
})
