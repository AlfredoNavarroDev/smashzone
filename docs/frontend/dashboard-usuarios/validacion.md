# Validación — dashboard-usuarios

No hay formularios de creación en esta unidad (los usuarios se crean vía
`auth`, no desde el panel admin) — solo controles de cambio de estado:

| Control | Regla en el cliente |
|---|---|
| Cambiar rol / habilitar-deshabilitar | Deshabilitado si el usuario de la fila es el actor logueado (`esYo`, `DashboardUsuarios.tsx:208-222`) — el cliente impide que un Admin se quite su propio acceso o rol desde esta pantalla. El backend no tiene esta restricción explícita (`docs/backend/admin-usuarios/README.md` no la menciona); es puramente defensivo del lado del cliente. |
| Confirmación nativa | Ambas acciones (`onCambiarRol`, `onToggleEstado`) piden `confirm(...)` antes de llamar a la API — ninguna validación de contenido, solo una pausa para evitar el clic accidental. |

No hay validación de rango/formato en los filtros de búsqueda (texto
libre, sin mínimo de caracteres).
