export type PurchaseDraft = {
  salaId: number
  paqueteId: number
  extras: Record<number, number>
}

export type PurchaseReturnState = {
  purchaseStep?: 'camaras' | 'reservar'
  purchaseDraft?: PurchaseDraft
}

export function hasCompletePurchaseDraft(draft: PurchaseDraft): boolean {
  return draft.salaId > 0 && draft.paqueteId > 0
}
