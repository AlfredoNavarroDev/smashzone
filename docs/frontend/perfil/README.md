# perfil

Página de cuenta propia: ver datos, editarlos, cambiar contraseña y
cerrar sesión. **No incluye historial de reservas** — pese a lo que
sugiere el nombre de commits anteriores (`9718d14 feat(perfil): mostrar
historial de reservas del cliente`), ese historial vive hoy en la pestaña
"Mis Reservas" de `smashzone-3d`, no aquí (ver `dudas-recurrentes.md`).

**Files:** `pages/perfil/Perfil.tsx`, `pages/perfil/Perfil.css`,
`pages/perfil/Perfil.test.tsx`, `pages/perfil/ClientProfileOverlay.tsx`.
Consume `api/auth.ts` (`actualizarPerfil`, `cambiarPassword`) y
`context/AuthProvider` (cross-cutting).

`ClientProfileOverlay.tsx` se documenta en esta misma unidad: es solo un
wrapper de modal (portal + foco atrapado + `Escape` para cerrar) sobre
`Perfil`, sin lógica de perfil propia.

## Rutas / entry points

| Ruta | Render | Quién la ve |
|---|---|---|
| `/perfil` | `Perfil` a pantalla completa, dentro de `Layout` | `Admin`/`Staff` (tras `RequireAuth`) |
| `/perfil` con sesión `Cliente` | Redirige a `/?perfil=1` | `Cliente` |
| `/?perfil=1` | `ClientProfileOverlay` → `<Perfil embedded />` como modal sobre `smashzone-3d` | `Cliente` autenticado |

`Perfil.tsx:108` hace la redirección: si no está `embedded` y el usuario
es `Cliente`, `<Navigate to="/?perfil=1" replace />` — un `Cliente` nunca
ve la versión de página completa, siempre la modal sobre la landing.
