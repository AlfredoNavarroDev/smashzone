# Tests — smashzone-3d

No hay un `SmashZone3D.test.tsx` que monte el componente completo —la
cobertura está en los módulos puros extraídos para poder testearlos sin
WebGL/Lenis/el DOM completo de la landing:

- `purchaseDraft.test.ts` — `hasCompletePurchaseDraft`: vuelve a
  "cámaras" si falta `salaId` o `paqueteId`; permite continuar a
  "reservar" con sala y paquete elegidos aunque no haya extras en el
  carrito.
- `reservaAuthGate.test.ts` — `resolverDestinoReservar`: manda a `login`
  sin sesión real, deja avanzar a `reservar` con sesión real.
- `reservaTotal.test.ts` — `calcularTotalMostrado`: usa el total del
  carrito si no hay reserva pendiente de pago; usa el total de la reserva
  ya creada aunque el carrito se haya vaciado a `{}` tras crearla (caso
  de regresión documentado en el propio test, ver `flujo.md`).
- `extrasCarrito.test.ts` — el arsenal extra arranca vacío (`{}`), sin
  ítems precargados sin que el cliente los agregue explícitamente.

El resto de la lógica de `SmashZone3D.tsx` (carga de catálogo, creación
de reserva, pago con Culqi, "Mis reservas") no tiene test de componente
propio en este repo.
