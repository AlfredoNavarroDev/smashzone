# Dudas recurrentes — smashzone-3d

**P: ¿Por qué el total que se ve en el ticket no siempre viene del
carrito?**
R: Porque una vez que existe una reserva creada (`reservaPendientePago`),
el total mostrado se toma de `reservaPendientePago.montoTotal` — el valor
que calculó y persistió el backend — y no de `desgloseCarrito.montoTotal`
(cálculo local sobre el carrito). Es deliberado: al crear la reserva el
carrito se vacía, y sin esa preferencia el ticket mostraría S/0 en extras
aunque la reserva creada sí los cobre. Ver `flujo.md` y
`reservaTotal.test.ts`.

**P: Elegí una sala/horario que ya tengo reservado y el formulario me
dejó enviar igual, ¿es un bug?**
R: No, es a propósito. El banner de solapamiento (`solapamientoDetectado`)
es solo informativo — el cliente no bloquea el envío. El backend es quien
rechaza con `409` si de verdad hay solapamiento (`docs/backend/reservas/
flujo.md`). Ver `validacion.md`.

**P: ¿Por qué el banner de "voucher emitido" a veces mostraba "undefined"
en vez del nombre de la sala?**
R: Corregido. El tipo `VoucherDTO` del frontend asumía campos `sala`/
`paquete`/`fechaHoraInicio`/`fechaHoraFin` que el `VoucherDTO` real del
backend (`Backend/Backend/DTOs/PagoDTOs.cs`) nunca definió — contra el
backend real esos campos llegaban `undefined`, oculto en modo demo
porque el simulador local sí los incluía. Se corrigió en el backend
(`PagoService.CrearAsync` ahora incluye `IdSalaNavigation`/
`IdPaqueteNavigation` y popula `Sala`/`Paquete`/`FechaHoraInicio`/
`FechaHoraFin` en el `VoucherDTO`, con test de regresión en
`PagoServiceTests.Crear_PagoConTarjetaExitoso_VoucherIncluyeSalaPaqueteYHorario`)
en vez de en el frontend, porque esos datos ya vivían en el backend y el
frontend solo necesitaba que se los mandaran. Ver `flujo.md`.

**P: ¿Por qué el estado `staffModalOpen`/`adminTab` existe en el código
si no se usa en ningún lado?**
R: Es resto de un diseño anterior en el que el panel admin vivía dentro
de la misma página 3D. Después del commit `7ba62ef` el panel se separó a
rutas propias (`dashboard-negocio`, `dashboard-usuarios`) y ese estado
quedó sin limpiar. Ver `notas.md`.
