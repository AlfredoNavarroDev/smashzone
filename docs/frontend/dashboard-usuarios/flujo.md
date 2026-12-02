# Flujo — dashboard-usuarios

## `DirectorioUsuarios` (`DashboardUsuarios.tsx:103-246`)

Carga `admin.resumenUsuarios()` + `admin.listarUsuarios(filtro)` juntos
(`Promise.all`) al montar, cada 30 s, y cada vez que cambia `filtro`
(paginación/texto/rol/activo/online) — `GET /api/admin/usuarios` y
`GET /api/admin/usuarios/resumen` (`docs/backend/admin-usuarios/README.md`).
`admin.listarRoles()` se pide una sola vez, aparte, sin refresco
periódico (los roles no cambian en caliente).

**Búsqueda con debounce:** el texto escrito en el buscador no dispara
`filtro` directo — hay un `setTimeout` de 300 ms (línea 142-145) que
actualiza `filtro.texto` y resetea a página 1. Los filtros de
dropdown/stat-cards (rol, activo, online) sí aplican de inmediato, sin
debounce.

**Cambiar rol / estado:** `onCambiarRol`/`onToggleEstado` piden
confirmación nativa (`confirm(...)`) antes de llamar a `admin.cambiarRol`
/`admin.cambiarEstado` → `PUT /api/admin/usuarios/{id}/rol` /
`PUT /api/admin/usuarios/{id}/estado` — coincide 1:1 con
`docs/backend/admin-usuarios/README.md`. El propio usuario logueado
(`esYo`) tiene ambos controles deshabilitados — no puede cambiarse el rol
ni deshabilitarse a sí mismo desde esta pantalla (el backend no impide
esto explícitamente; es una restricción solo del cliente, ver
`validacion.md`).

**Enlace directo con `:id`:** si la ruta trae un id, `admin.obtenerUsuario(id)`
precarga el texto de búsqueda con el email de ese usuario
(`GET /api/admin/usuarios/{id:guid}`) — no filtra el listado por id
directamente, filtra por el texto derivado.

## `AdminSesiones` (gestión operativa de reservas)

Carga `listarReservas(currentUser, undefined, token)` sin filtro de
estado al montar — ve **todas** las reservas (Admin/Staff no se filtran
por dueño en el backend, `docs/backend/reservas/flujo.md`). Tres acciones
por fila, exclusivas entre sí según el estado actual:

| Estado actual | Acción | Llamada |
|---|---|---|
| `Pendiente` | "Cobrar Caja" | `procesarPago({ idReserva, idMetodoPago: 3, exitoso: true }, ...)` → `POST /api/pagos`, método 3 = Efectivo |
| `Confirmada` | "Iniciar Sala" | `cambiarEstadoReserva(id, 'EnProceso', ...)` → `PUT /api/reservas/{id}/estado` |
| `EnProceso` | "Finalizar" | `cambiarEstadoReserva(id, 'Completada', ...)` |

"Cobrar Caja" manda `idMetodoPago: 3` con `exitoso: true` fijo, sin
formulario — es un pago manual en efectivo ya confirmado por el operador
antes de hacer clic; coincide con `docs/backend/pagos/flujo.md` (método
no-tarjeta exige `actorEsStaffOAdmin` y `dto.Exitoso` booleano). No hay
forma desde esta UI de registrar un pago manual **fallido**
(`exitoso: false`) — el botón solo cubre el camino feliz.

El nombre del cliente en cada fila (`r.nombreCliente`) es un `<Link>` a
`/admin/usuarios/{idCliente}` — abre el directorio de usuarios
precargado con ese cliente (ver sección anterior).

### Columna "Cliente & Contacto" (corregido)

La cabecera de la tabla dice "Cliente & Contacto" (`AdminSesiones.tsx:90`).
El backend expone `EmailCliente`/`TelefonoCliente` en `ReservaDetalleDTO`
desde el commit `c8d135c` (`Backend/Backend/DTOs/ReservaDTOs.cs:33-35`);
el tipo del frontend se actualizó para declarar
`emailCliente`/`telefonoCliente` (`types/api.types.ts`) y la celda ahora
renderiza ambos (cuando vienen informados) bajo el nombre del cliente,
antes del id corto de la reserva. Ver `notas.md`.
