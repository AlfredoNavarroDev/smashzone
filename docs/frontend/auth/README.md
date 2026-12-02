# auth

Formulario único de inicio de sesión y registro (dos rutas, un solo
componente). Resuelve a dónde va el usuario después según su rol y, si
venía de un intento de reservar sin sesión, reanuda exactamente ese punto
del flujo de compra en `smashzone-3d`.

**Files:** `pages/auth/Login.tsx` (rutas `/login` y `/registro`),
`pages/auth/Registro.tsx`, `pages/auth/Login.css`,
`pages/auth/Login.test.tsx`. Consume `api/auth.ts` y
`context/AuthProvider` (cross-cutting, ver `docs/frontend/README.md`).

## Rutas

| Ruta | Componente | Modo inicial |
|---|---|---|
| `/login` | `Login` | `login` |
| `/registro` | `Registro` → `<Login initialMode="register" />` | `register` |

`Registro.tsx` no tiene lógica propia (`pages/auth/Registro.tsx:1-5`): es
un alias de ruta sobre el mismo formulario. El modo (`login`/`register`)
alterna dentro de la misma pantalla con el botón "Regístrate"/"Inicia
sesión" (`Login.tsx:31-34`), no hay dos componentes de formulario
distintos.
