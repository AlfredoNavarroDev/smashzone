# Validación — perfil

HTML5 nativo más `validarPasswordSegura` (`src/utils/passwordRules.ts`)
para la contraseña nueva:

| Campo | Regla en el cliente |
|---|---|
| `Nombre` / `Apellido` | `required`, `maxLength={100}` — coincide con `docs/backend/usuarios/validacion.md` (`ActualizarPerfilDTO`). |
| `Teléfono` | `maxLength={20}`, opcional, sin formato — coincide con el backend. |
| `Contraseña actual` | `required`, sin regla de forma (el backend la verifica contra el hash guardado, no por formato). |
| `Contraseña nueva` | `required`, `minLength={8}` + `validarPasswordSegura` en `cambiarPwd` antes del submit — ya iguala al backend: `PasswordSegura` exige minúscula, mayúscula y dígito (`docs/backend/usuarios/validacion.md`). Mismo helper que en la unidad `auth` (ver `docs/frontend/auth/validacion.md`), aquí para el cambio de contraseña en vez del registro. |

Ninguna validación compara `Contraseña nueva` contra `Contraseña actual`
— ni el cliente ni el backend lo hacen (`docs/backend/usuarios/
validacion.md` lo marca explícitamente como hueco no corregido).
