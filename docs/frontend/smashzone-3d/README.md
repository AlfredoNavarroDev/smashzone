# smashzone-3d

Landing comercial 3D de SmashZone y, en el mismo componente, todo el
flujo de reserva: catálogo público (cámaras/salas, paquetes, ítems extra),
carrito de extras, formulario de reserva, pago con Culqi y el listado
"Mis reservas" del cliente logueado. Es la ruta raíz (`/`) y la unidad más
grande del frontend — mezcla una landing con scroll-animado (Lenis +
WebGL) con el core transaccional de negocio.

**Files:** `pages/client/SmashZone3D.tsx`,
`pages/client/ReservationControls.tsx` (+ `.css`) — selects, date/time/people
pickers, puramente de presentación, sin llamadas a API, usados solo por
este formulario —, `pages/client/purchaseDraft.ts` (+ test),
`pages/client/reservaTotal.ts` (+ test), `pages/client/reservaAuthGate.ts`
(+ test), `pages/client/extrasCarrito.ts` (+ test). Consume `api/salas.ts`,
`api/paquetes.ts`, `api/inventario.ts`, `api/reservas.ts`, `api/pagos.ts`,
`api/culqi.ts`.

`ReservationControls.tsx`, `purchaseDraft.ts`, `reservaTotal.ts`,
`reservaAuthGate.ts` y `extrasCarrito.ts` se documentan en esta misma
unidad y no por separado: ninguno hace una llamada de red propia ni se
usa fuera de `SmashZone3D.tsx`, son los módulos puros que se extrajeron de
ahí únicamente para poder testearlos sin montar todo el componente.

## Rutas / entry points

| Ruta | Condición | Qué muestra |
|---|---|---|
| `/` | siempre | Landing completa; catálogo público visible sin sesión |
| `/` con `state.purchaseStep` | tras volver de `/login` | Restaura sala/paquete/extras elegidos y salta directo al capítulo correspondiente |
| `/?perfil=1` | con sesión de `Cliente` | Monta `ClientProfileOverlay` (unidad `perfil`) como modal sobre la landing |

No hay guard de router (`RequireAuth`) sobre `/` — es pública a propósito
(catálogo visible sin login). El control de acceso a "Reservar y Pagar" y
"Mis Reservas" es interno al componente (ver `flujo.md`), no un guard de
ruta.
