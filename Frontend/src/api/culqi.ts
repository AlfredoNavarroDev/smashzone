export interface CulqiCheckoutSettings {
  title: string
  currency: string
  description: string
  amount: number
}

// Culqi exige que "order" sea un Order ID real creado antes vía su API de
// Órdenes (ord_live_...); un identificador propio como el GUID de la reserva
// no pasa su validación. Lo omitimos: sin "order" el checkout solo muestra
// tarjeta, que es justo lo que necesitamos por ahora (Yape queda pendiente).
export function buildCulqiCheckoutSettings(montoTotalSoles: number, idReserva: string): CulqiCheckoutSettings {
  return {
    title: 'SmashZone',
    currency: 'PEN',
    description: `Reserva #${idReserva}`,
    amount: Math.round(montoTotalSoles * 100),
  }
}

export interface CulqiGlobalLike {
  token?: { id: string } | null
  error?: { user_message?: string } | null
}

export type CulqiResult = { type: 'token'; tokenId: string } | { type: 'error'; message: string } | { type: 'cancelled' }

export function isCulqiPublicKeyConfigured(publicKey: string | undefined): boolean {
  return Boolean(publicKey) && publicKey !== 'pk_test_...'
}

export function readCulqiResult(culqi: CulqiGlobalLike): CulqiResult {
  if (culqi.token?.id) return { type: 'token', tokenId: culqi.token.id }
  if (culqi.error) return { type: 'error', message: culqi.error.user_message ?? 'El pago fue rechazado por la pasarela.' }
  return { type: 'cancelled' }
}

export interface CulqiCheckoutWidget extends CulqiGlobalLike {
  publicKey: string
  settings: (settings: CulqiCheckoutSettings) => void
  open: () => void
}

declare global {
  interface Window {
    Culqi?: CulqiCheckoutWidget
    culqi?: () => void
  }
}
