import { describe, it, expect } from 'vitest'
import { calcularTotalMostrado } from './reservaTotal'

describe('calcularTotalMostrado', () => {
  it('usa el total del carrito cuando no hay reserva pendiente de pago', () => {
    expect(calcularTotalMostrado(140, null)).toBe(140)
  })

  it('usa el total de la reserva confirmada aunque el carrito se haya reseteado a solo el paquete', () => {
    // Bug real: tras crear la reserva, extrasCarrito se resetea a {} y el
    // carrito vuelve a mostrar solo el precio del paquete (140), pero la
    // reserva ya creada guarda el total real con arsenal extra (191).
    expect(calcularTotalMostrado(140, 191)).toBe(191)
  })
})
