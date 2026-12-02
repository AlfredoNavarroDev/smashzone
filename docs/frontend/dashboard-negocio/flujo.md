# Flujo — dashboard-negocio

## `ResumenNegocio` (`DashboardNegocio.tsx:154-231`)

Carga `reportes.ingresosPorMes()`, `reportes.paquetesMasDemandados()` y
`reportes.horasPico()` en paralelo al montar, y cada 30 s
(`REFRESCO_MS`) vía `setInterval` — sin parámetros `desde`/`hasta`
aunque los tres endpoints los aceptan (`docs/backend/reportes/README.md`):
siempre pide el reporte completo sin filtro de rango, y el filtro visual
de "6 meses / 12 meses" (`periodo`) se aplica **en el cliente**
(`ultimosMeses`, línea 25-37) sobre los datos ya traídos, no como un
nuevo request con `desde`/`hasta` distintos.

KPIs mostrados: ingresos del período filtrado (solo pagos exitosos, según
el comentario de la propia UI), total de reservas (incluye pendientes de
pago, no solo confirmadas), paquete líder (con empate si hay más de uno
con el mismo conteo) y hora pico. El link "Gestionar reservas" en el KPI
de reservas apunta a `/admin/usuarios#reservas` — es decir, a la unidad
`dashboard-usuarios`, no a nada dentro de esta misma unidad.

## `DashboardCatalogo` (CRUD de salas/paquetes/inventario)

Tres pestañas (`salas`/`paquetes`/`inventario`), cada una con su propio
`listar*` al montar (`Promise.all`, línea 40-61) y un modal único
(`CatalogoModal`) reusado para crear/editar cualquiera de los tres tipos
según `ModalState.tipo`.

- **Crear/editar:** `onSubmit` arma el DTO del tipo correspondiente y
  llama a `crearX`/`actualizarX` de la API respectiva — coincide 1:1 con
  `docs/backend/salas/README.md`, `paquetes/README.md`,
  `inventario/README.md` (mismos campos, mismos endpoints).
- **Activar/desactivar:** cada fila tiene un botón que pide confirmación
  nativa (`window.confirm`) antes de llamar a `cambiarEstadoX(id, !activo)`
  — no hay soft-delete real distinto de este toggle, igual que en el
  backend (sin endpoint de borrado, ver los README de `salas`/`paquetes`/
  `inventario`).
- El token para las mutaciones se lee directo de `localStorage` con una
  constante local (`TOKEN_KEY = 'smashzone.token'`,
  `DashboardCatalogo.tsx:12-15`) en vez de usar `tokenStorage` de
  `api/http.ts` — mismo valor, dos formas de leerlo (ver `notas.md`).
