# dashboard-usuarios

Directorio administrativo de usuarios (buscar, filtrar, cambiar rol,
habilitar/deshabilitar) y, en la misma ruta bajo un ancla, la gestión
operativa de reservas (cobrar en caja, iniciar sala, finalizar sesión).
El directorio es exclusivo de `Admin`; la gestión de reservas también la
usa `Staff` desde una ruta separada.

**Files:** `pages/admin/DashboardUsuarios.tsx` (+ `.css`,
`DashboardUsuarios.test.tsx`), `pages/admin/AdminSesiones.tsx` (+ `.css`,
`AdminSesiones.test.tsx`), `pages/admin/UsersGlass.tsx` (+
`fitGlassImage*.ts`, decorativo). Consume `api/admin.ts`,
`api/reservas.ts`, `api/pagos.ts`.

`AdminSesiones.tsx` se documenta en esta misma unidad: es el mismo
componente montado en dos puntos distintos (ver tabla de rutas), no una
pantalla independiente con su propia identidad de unidad.

## Rutas / entry points

| Ruta | Rol requerido | Qué muestra |
|---|---|---|
| `/admin/usuarios`, `/admin/usuarios/:id` | `Admin` (`RequireRole roles={['Admin']}`) | `DirectorioUsuarios` (pestaña "Directorio de usuarios") |
| `/admin/usuarios#reservas` | `Admin` | `AdminSesiones` como pestaña "Gestionar reservas" |
| `/admin/sesiones` | `Admin` **o** `Staff` (`RequireRole roles={['Admin','Staff']}`) | Un wrapper (`ReservasOperativas`, en `App.tsx:15-18`) que redirige a `/admin/usuarios#reservas` si el actor es `Admin`, o monta `AdminSesiones` directo si es `Staff` — `Staff` no tiene acceso al directorio de usuarios, solo a esta pantalla. |

El `:id` opcional en `/admin/usuarios/:id` no cambia la vista — solo
precarga el cuadro de búsqueda con el email de ese usuario
(`DirectorioUsuarios`, línea 129-132), para enlaces directos desde otras
pantallas (ej. el nombre del cliente en `AdminSesiones`).
