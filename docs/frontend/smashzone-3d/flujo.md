# Flujo — smashzone-3d

## Carga de datos (`cargarTodo`, `SmashZone3D.tsx:247-279`)

Se ejecuta al montar y cada vez que cambia `sesionReal` o el filtro de
estado (`useEffect` en la línea 281-284). Dos bloques independientes, con
su propio `try/catch`:

1. **Catálogo público** (`listarSalas`, `listarPaquetes`,
   `listarInventario`) — se pide siempre, con o sin sesión. Si falla,
   limpia los tres arreglos y muestra un banner de error, pero no bloquea
   el resto de la landing.
2. **Reservas propias** (`listarReservas(actor, filtro, token)`) — solo
   si `isAuthenticated && token`; si no hay sesión, `reservas` se vacía
   sin pedir nada. Si falla, solo afecta el banner, no el catálogo.

Separar ambos bloques es deliberado (commit `bc06948`,
"no tumbar el catálogo público si falla la carga de reservas"): antes, un
error en `/api/reservas` podía dejar la landing pública sin cámaras ni
paquetes.

## Puerta de autenticación para reservar (`reservaAuthGate.ts`)

`resolverDestinoReservar(isAuthenticated)` es una función pura:
`'login'` si no hay sesión, `'reservar'` si la hay. Se llama en dos
puntos (cinturón y tirantes):

- `irAReservarOLogin` — al hacer clic en la pestaña "2. Reservar y Pagar".
- `handleCrearReserva` — justo antes de enviar el formulario, por si la
  pestaña se alcanzó sin pasar por el botón.

Si resuelve `'login'`, `irALoginConSeleccion` (`SmashZone3D.tsx:430-437`)
construye un `PurchaseDraft` (`{ salaId, paqueteId, extras }`) con la
selección actual y navega a `/login` con
`state: { from: '/', purchaseStep, purchaseDraft }`, donde `purchaseStep`
es `'reservar'` solo si `hasCompletePurchaseDraft(draft)` —
`purchaseDraft.ts:12-14`: `salaId > 0 && paqueteId > 0` — y `'camaras'` en
otro caso (sala o paquete sin elegir todavía).

Al volver autenticado (`returningToPurchase`, línea 232-245), el efecto
restaura `selectedSalaId`/`selectedPaqueteId`/`extrasCarrito` desde
`location.state.purchaseDraft`, hace scroll a `0.92` (capítulo 4,
"reservar") o `0.38` (capítulo 2, "cámaras") según `purchaseStep`, y
limpia el estado de navegación para que un refresh no lo repita.

## Crear la reserva (`handleCrearReserva`, línea 448-494)

Validación en el cliente antes de llamar a la API: solo que haya
`salaSeleccionada` y `paqueteSeleccionado` (si no, banner de error) y la
puerta de autenticación arriba. **No valida fecha futura, solapamiento ni
cupo** — eso lo resuelve el backend; ver `validacion.md`.

`crearReserva(dto, currentUser, token)` llama a `POST /api/reservas`
(`docs/backend/reservas/README.md`). Al tener éxito:

- `reservaPendientePago` se fija con la `ReservaDetalleDTO` que devolvió
  el backend (incluye el `montoTotal` ya calculado server-side).
- `extrasCarrito` se resetea a `{}` — ver "Total mostrado" abajo para por
  qué esto no hace que el ticket muestre S/0 en extras.
- `cargarTodo()` se vuelve a ejecutar (refresca "Mis reservas" y
  re-valida que la sala/paquete elegidos sigan activos).

## Total mostrado: preview de cliente vs. verdad del servidor

`totalMostrado = calcularTotalMostrado(desgloseCarrito.montoTotal,
reservaPendientePago?.montoTotal)` (`reservaTotal.ts:1-6`):

```
calcularTotalMostrado(totalCarrito, montoReservaPendiente) =
  montoReservaPendiente ?? totalCarrito
```

- `desgloseCarrito.montoTotal` (`SmashZone3D.tsx:382-400`) es un cálculo
  **100% cliente**: `paquete.precio + Σ item.precioUnitario × cantidad`
  sobre el catálogo ya cargado, redondeado a 2 decimales en JS. Es solo
  una vista previa mientras el usuario todavía está armando el carrito —
  nunca se envía al backend como monto, el DTO de reserva no tiene campo
  de monto (ver `docs/backend/reservas/flujo.md`, paso 9: `MontoTotal` lo
  calcula el servidor).
- En cuanto existe una reserva creada (`reservaPendientePago` no nulo), el
  total mostrado cambia a `reservaPendientePago.montoTotal` — el valor
  que persistió el backend (`MontoPaquete + MontoExtras`, columna SQL
  calculada según `docs/backend/reservas/README.md`).
- Este cambio existe específicamente porque, al crear la reserva,
  `extrasCarrito` se vacía (paso anterior): sin la preferencia por
  `reservaPendientePago.montoTotal`, el ticket mostraría solo el precio
  del paquete, como si los extras ya pagados hubieran desaparecido.
  `reservaTotal.test.ts` lo fija como test de regresión explícito ("Bug
  real: tras crear la reserva, extrasCarrito se resetea a {} ... pero la
  reserva ya creada guarda el total real con arsenal extra").
- Conclusión: el cliente nunca recalcula ni cuestiona el total del
  servidor una vez que la reserva existe; el único total calculado en el
  cliente es el preview previo al submit, y es fiable precisamente porque
  usa los mismos precios de catálogo que el backend releerá server-side
  (el usuario no puede editar precios).

## Pago con Culqi (`handlePagarConCulqi`, línea 496-550)

El widget de Culqi se carga por `<script>` global en `index.html`
(`https://checkout.culqi.com/js/v4`), no por npm — de ahí el chequeo
`window.Culqi` antes de usarlo. `buildCulqiCheckoutSettings` (`api/culqi.ts`)
convierte soles a céntimos y **omite el campo `order`** a propósito: Culqi
exige ahí un Order ID real creado antes vía su propia API de Órdenes; un
id propio (el GUID de la reserva) no pasa su validación, así que se omite
y el checkout queda limitado a tarjeta (Yape pendiente).

En el callback global `window.culqi`, `readCulqiResult` clasifica la
respuesta del widget en `token` / `error` / `cancelled`. Con `token`, llama
`procesarPago({ idReserva, idMetodoPago: 1, culqiToken }, currentUser, token)`
→ `POST /api/pagos` — coincide exactamente con
`docs/backend/pagos/flujo.md` (método 1 = Tarjeta, exige `CulqiToken`).

### Mismatch corregido: el voucher no enviaba sala/paquete/horario

El tipo `VoucherDTO` del frontend (`types/api.types.ts:228-240`) declara
`sala`, `paquete`, `fechaHoraInicio` y `fechaHoraFin`, y el banner de éxito
los usa directo: `{voucherEmitido.sala} • S/ {voucherEmitido.monto...}`
(`SmashZone3D.tsx:1438`). El `VoucherDTO` del backend
(`Backend/Backend/DTOs/PagoDTOs.cs:12-22`) no tenía esos cuatro campos —
contra el backend real, `voucherEmitido.sala` llegaba `undefined` y el
banner mostraba literalmente "undefined • S/ 214.00 • Confirmada".

Corregido en el backend: `VoucherDTO` ahora incluye `Sala`, `Paquete`,
`FechaHoraInicio` y `FechaHoraFin`; `PagoService.CrearAsync` hace
`Include(r => r.IdSalaNavigation)`/`Include(r => r.IdPaqueteNavigation)`
sobre la reserva y los popula al construir el voucher (ver
`docs/backend/pagos/flujo.md`). Test de regresión:
`PagoServiceTests.Crear_PagoConTarjetaExitoso_VoucherIncluyeSalaPaqueteYHorario`.

El simulador local (`api/pagos.ts`, activo solo con
`VITE_ENABLE_MOCK=true`) ya construía un `VoucherDTO` con estos cuatro
campos, por eso el bug nunca se veía en modo demo — ahora ambos
(mock y backend real) devuelven la misma forma.

## "Mis reservas" (línea 1449-1552)

Filtra `reservas` por `r.idCliente === currentUser.id` en el cliente,
aunque `listarReservas` para un `Cliente` ya le pide al backend solo sus
propias reservas (`docs/backend/reservas/flujo.md`) — redundante pero
inofensivo. Botón "Pagar" solo si `estado === 'Pendiente'`; "Cancelar"
solo si `'Pendiente'` o `'Confirmada'` — coincide exactamente con la tabla
de transiciones válidas del backend
(`docs/backend/reservas/flujo.md`, `PUT /estado`).

## Estado muerto

`staffModalOpen`/`setStaffModalOpen` y `adminTab`/`setAdminTab`
(`SmashZone3D.tsx:175-176`) se declaran pero no se leen ni se asignan en
ningún otro punto del archivo — resto de un diseño anterior de panel
admin de una sola página, antes de que el commit `7ba62ef` ("separar
experiencia 3D de cliente y panel administrativo... en vistas dedicadas")
moviera el panel admin a `dashboard-negocio`/`dashboard-usuarios`. Ver
`notas.md`.
