# Notas — dashboard-usuarios

## Dependencias

- Consume `api/admin.ts` (`DirectorioUsuarios`) y `api/reservas.ts` +
  `api/pagos.ts` (`AdminSesiones`).
- Usa `pages/admin/UsersGlass.tsx` (+ `fitGlassImage*.ts`) — piezas de
  vidrio decorativas específicas de esta unidad, sin lógica de negocio.
- Comparte `pages/admin/AdminSectionNav` con `dashboard-negocio` (misma
  nav de pestañas, cross-cutting).

## Notas

- **Campos de contacto ahora mostrados (corregido).** El backend añadió
  `EmailCliente`/`TelefonoCliente` a `ReservaDetalleDTO` (commit
  `c8d135c`, `Backend/Backend/DTOs/ReservaDTOs.cs:33-35`); el tipo del
  frontend (`types/api.types.ts`) no los declaraba y la columna
  "Cliente & Contacto" de `AdminSesiones` solo mostraba el nombre. Se
  agregó `emailCliente`/`telefonoCliente` a `ReservaDetalleDTO` en
  `types/api.types.ts` y `AdminSesiones.tsx` ahora los renderiza bajo el
  nombre del cliente (test:
  `AdminSesiones.test.tsx` → "muestra el email y teléfono del cliente").
- `AdminSesiones.tsx` no distingue, en su propio archivo, si está montado
  por la ruta de `Staff` (`/admin/sesiones`) o por la pestaña de `Admin`
  (`/admin/usuarios#reservas`) — el componente es idéntico en ambos
  casos; el control de quién llega a cada ruta vive enteramente en
  `App.tsx`/`router/guards.tsx`, no aquí.
