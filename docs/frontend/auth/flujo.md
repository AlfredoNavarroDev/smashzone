# Flujo — auth

## Si ya hay sesión (`Login.tsx:25`)

Antes de pintar el formulario, si `isAuthenticated && usuario` el
componente devuelve `<Navigate>` directo: `Admin` → `/admin`, `Cliente` →
`/` (con `clientReturnState`, ver abajo), cualquier otro rol (`Staff`) →
`/perfil`. Un usuario ya logueado nunca ve el formulario aunque navegue a
`/login` o `/registro` a mano.

## Reanudar una reserva interrumpida por el login

`RequireAuth` (`router/guards.tsx:6-11`) redirige a `/login` guardando
`state: { from: location.pathname }` cuando una ruta protegida se pide sin
sesión. Por separado, `smashzone-3d` manda a `/login` con
`state: { from: '/', purchaseStep, purchaseDraft }` cuando el visitante
intenta reservar sin sesión (`irALoginConSeleccion`, ver
`docs/frontend/smashzone-3d/flujo.md`).

`Login.tsx:15-19` lee ese `location.state` y construye
`clientReturnState` a partir de él: `purchaseStep` es `'reservar'` solo si
el estado entrante lo pedía explícitamente, `'camaras'` en cualquier otro
caso (incluido no venir de una selección). `purchaseDraft` solo se incluye
si el estado entrante lo traía.

## `onSubmit` (`Login.tsx:36-69`)

1. En modo registro, si `password !== confirmar` corta antes de llamar a
   la API (único chequeo cruzado entre dos campos del formulario).
2. **Registro:** `authApi.registro(...)` (`POST /api/auth/registro`) y
   acto seguido `login(email, password)` — necesario porque el registro
   del backend **no devuelve token**, solo `201 + UsuarioDTO` (ver
   `docs/backend/auth/README.md`); el frontend debe loguear explícito
   para obtener el JWT. Si tiene éxito, navega a `/` con
   `clientReturnState` (un registro nuevo siempre es `Cliente`, nunca
   hay rol `Admin`/`Staff` que crear desde este formulario).
3. **Login:** `login(email, password)`. Si el rol es `Cliente`, navega a
   `/` con `clientReturnState` ignorando `location.state.from` — un
   cliente siempre vuelve a la experiencia 3D, nunca a una ruta de panel
   aunque `from` apuntara a una. Si no es `Cliente`, navega a
   `from ?? (Admin ? '/admin' : '/perfil')` — así Staff/Admin sí respeta
   el `from` que dejó `RequireAuth`.
4. Cualquier error (de `registro` o `login`) se muestra tal cual
   (`err.message`) en un `role="alert"` — incluye los mensajes del
   backend sin reescribirlos, así que el diseño "no revelar si el email
   existe" del login (`docs/backend/auth/flujo.md`) llega intacto hasta
   la UI: credenciales malas y cuenta inexistente muestran el mismo
   texto, cuenta deshabilitada muestra uno distinto.

## Campos deshabilitados, no ocultos

Los campos que solo aplican a registro (`Nombre`, `Apellido`, `Teléfono`,
`Confirmar contraseña`) se marcan `disabled` + `inert` + `aria-hidden` en
modo login en vez de desmontarse (`Login.tsx:84-121`) — permite la
animación de expansión CSS (`login-expand`/`is-open`) sin remontar el
formulario ni perder el valor tipeado si el usuario alterna de modo antes
de enviar.
