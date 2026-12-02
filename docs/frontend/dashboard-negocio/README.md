# dashboard-negocio

Panel de Admin en `/admin`: resumen de métricas de negocio (ingresos,
paquete más demandado, hora pico) y, en la misma ruta bajo un ancla,
gestión CRUD del catálogo (salas, paquetes, inventario). Solo `Admin`
(`RequireRole roles={['Admin']}`, `App.tsx:42-47`).

**Files:** `pages/admin/DashboardNegocio.tsx` (+ `.css`),
`pages/admin/DashboardCatalogo.tsx` (+ `.css`,
`DashboardCatalogo.test.tsx`). Consume `api/reportes.ts`, `api/salas.ts`,
`api/paquetes.ts`, `api/inventario.ts`.

`DashboardCatalogo.tsx` se documenta en esta misma unidad, no por
separado: no tiene ruta propia en `App.tsx` — se monta como una pestaña
interna de `DashboardNegocio` según el hash de la URL, nunca sola.

## Rutas / entry points

| Ruta | Pestaña activa | Componente |
|---|---|---|
| `/admin` | "Resumen" | `ResumenNegocio` (dentro de `DashboardNegocio.tsx`) |
| `/admin#catalogo` | "Catálogo" | `DashboardCatalogo` |
| `/admin/catalogo` | — | Redirige a `/admin#catalogo` (`App.tsx:46`) — no es una ruta real, solo un alias viejo. |

`DashboardNegocio.tsx:233-244` decide la pestaña leyendo
`useLocation().hash === '#catalogo'` — no hay `<Route>` para el catálogo,
el cambio de pestaña no es una navegación de router real más que por el
hash.
