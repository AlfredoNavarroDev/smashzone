# Validación — auth

HTML5 nativo (`required`, `type`, `minLength`, `maxLength`) más una
validación en JS: la fuerza de la contraseña (`utils/passwordRules.ts`) y
la comparación de contraseñas, ambas en el paso 1 de `flujo.md`.

| Campo | Regla en el cliente (`Login.tsx`) |
|---|---|
| `Email` | `type="email"` + `required` (siempre, login y registro) |
| `Password` (login) | `required`, sin `minLength` |
| `Password` (registro) | `required`, `minLength={8}` + `validarPasswordSegura` en JS antes del submit |
| `Confirmar contraseña` | `required` solo en registro; igualdad con `Password` verificada en JS antes del submit |
| `Nombre` / `Apellido` | `required`, `maxLength={100}` — solo en registro |
| `Teléfono` | opcional, `maxLength={20}`, sin validación de formato |

**Ya iguala al backend en la fuerza de la contraseña (corregido).** El
backend exige `PasswordSegura` — 8 a 100 caracteres, al menos una
minúscula, una mayúscula y un dígito (`docs/backend/auth/validacion.md`,
`PasswordRules.PasswordSegura`). Antes, el cliente solo exigía
`minLength={8}`, dejando pasar al submit una contraseña sin mayúscula ni
dígito que el backend recién rechazaba con `400`. Ahora `Login.tsx` llama
a `validarPasswordSegura` (`src/utils/passwordRules.ts`, mismas cuatro
reglas que `PasswordSegura`, mismos mensajes en español) antes de
enviar — el usuario ve el error específico ("debe incluir una mayúscula",
etc.) sin ir al servidor. Mismo helper se usa en `perfil` para el cambio
de contraseña (`docs/frontend/perfil/validacion.md`).

El resto de reglas del cliente sí coincide con las del backend
(`Nombre`/`Apellido` no-vacío + `maxLength 100`, `Teléfono` opcional +
`maxLength 20` sin formato) — ver `docs/backend/auth/validacion.md`.
