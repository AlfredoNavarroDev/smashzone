import { describe, expect, it } from 'vitest'
import { buildCulqiCheckoutSettings, isCulqiPublicKeyConfigured, readCulqiResult } from './culqi'

describe('buildCulqiCheckoutSettings', () => {
  it('convierte el monto de soles a céntimos para el widget de Culqi', () => {
    const settings = buildCulqiCheckoutSettings(49.9, 'reserva-123')

    expect(settings.amount).toBe(4990)
    expect(settings.currency).toBe('PEN')
    expect(settings.description).toContain('reserva-123')
  })

  it('no incluye el campo order (requiere un Order ID real de Culqi, no lo usamos para pago solo con tarjeta)', () => {
    const settings = buildCulqiCheckoutSettings(49.9, 'reserva-123')

    expect(settings).not.toHaveProperty('order')
  })
})

describe('readCulqiResult', () => {
  it('devuelve el token cuando Culqi aprueba el pago', () => {
    const resultado = readCulqiResult({ token: { id: 'tkn_test_abc123' } })

    expect(resultado).toEqual({ type: 'token', tokenId: 'tkn_test_abc123' })
  })

  it('devuelve el mensaje de error cuando Culqi rechaza el pago', () => {
    const resultado = readCulqiResult({ error: { user_message: 'Tarjeta rechazada por fondos insuficientes.' } })

    expect(resultado).toEqual({ type: 'error', message: 'Tarjeta rechazada por fondos insuficientes.' })
  })

  it('usa un mensaje genérico si Culqi no manda user_message', () => {
    const resultado = readCulqiResult({ error: {} })

    expect(resultado).toEqual({ type: 'error', message: 'El pago fue rechazado por la pasarela.' })
  })

  it('devuelve cancelled si el cliente cierra el popup sin pagar', () => {
    const resultado = readCulqiResult({})

    expect(resultado).toEqual({ type: 'cancelled' })
  })
})

describe('isCulqiPublicKeyConfigured', () => {
  it('es false si la variable de entorno no está definida', () => {
    expect(isCulqiPublicKeyConfigured(undefined)).toBe(false)
  })

  it('es false si queda el placeholder del .env.example', () => {
    expect(isCulqiPublicKeyConfigured('pk_test_...')).toBe(false)
  })

  it('es true si hay una llave pública real', () => {
    expect(isCulqiPublicKeyConfigured('pk_test_abc123')).toBe(true)
  })
})
