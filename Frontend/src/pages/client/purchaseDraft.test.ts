import { describe, expect, it } from 'vitest'
import { hasCompletePurchaseDraft } from './purchaseDraft'

describe('retorno al proceso de compra', () => {
  it('vuelve a cámaras cuando aún falta sala o paquete', () => {
    expect(hasCompletePurchaseDraft({ salaId: 0, paqueteId: 2, extras: { 7: 1 } })).toBe(false)
    expect(hasCompletePurchaseDraft({ salaId: 1, paqueteId: 0, extras: {} })).toBe(false)
  })

  it('continúa a reservar con sala y paquete aunque no haya extras', () => {
    expect(hasCompletePurchaseDraft({ salaId: 1, paqueteId: 2, extras: {} })).toBe(true)
    expect(hasCompletePurchaseDraft({ salaId: 1, paqueteId: 2, extras: { 7: 1 } })).toBe(true)
  })
})
