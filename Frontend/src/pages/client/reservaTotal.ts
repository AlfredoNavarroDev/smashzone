export function calcularTotalMostrado(
  totalCarrito: number,
  montoReservaPendiente: number | null | undefined
): number {
  return montoReservaPendiente ?? totalCarrito
}
