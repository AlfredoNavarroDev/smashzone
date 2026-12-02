# Notas — smashzone-3d

## Dependencias

- Consume `api/salas.ts`, `api/paquetes.ts`, `api/inventario.ts` (catálogo
  público), `api/reservas.ts`, `api/pagos.ts`, `api/culqi.ts`.
- Monta `ClientProfileOverlay` (unidad `perfil`) cuando la URL lleva
  `?perfil=1` con sesión de `Cliente`.
- Usa `components/keltic/Preloader`, `ShatterCanvas`, `CustomCursor`,
  `RageRoom3DStage` y `components/ui/shiny-button` — puramente visuales,
  sin lógica de negocio (cross-cutting, ver `docs/frontend/README.md`).

## Notas

- **Mismatch de contrato en `VoucherDTO` (corregido):** campos
  `sala`/`paquete`/`fechaHoraInicio`/`fechaHoraFin` que el backend no
  enviaba, visible en producción y enmascarado en modo demo — ver
  `flujo.md` para la corrección aplicada en `PagoService.CrearAsync`.
- **Estado muerto:** `staffModalOpen`/`setStaffModalOpen` y
  `adminTab`/`setAdminTab` (`SmashZone3D.tsx:175-176`) no se leen ni se
  escriben en ningún otro lugar del archivo. Candidato a limpieza segura
  (no cambia comportamiento visible).
- El carrito de extras y el formulario de reserva duplican, solo para
  mostrar un preview, el mismo cálculo de total que hace el backend
  (`montoPaquete + Σ precio × cantidad`). No es un problema mientras los
  precios de catálogo no sean editables por el usuario — ver
  `flujo.md`, sección "Total mostrado".
- El motor simulador local completo (`api/engine.ts`, `loadDb`/`saveDb`,
  y la lógica de negocio duplicada en `api/reservas.ts`/`api/pagos.ts`/
  `api/salas.ts`/etc.) solo se activa con `VITE_ENABLE_MOCK=true` — ver
  `docs/frontend/README.md` para su alcance y por qué reimplementa reglas
  que ya viven en el backend.
