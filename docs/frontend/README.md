# Frontend — SmashZone

Referencia del frontend real (Vite + React 19 + TypeScript,
`react-router-dom` v7, tests con Vitest + `@testing-library/react`, vía
`npm run test` → `vitest run`, dentro de `Frontend/`). Cada carpeta
documenta una ruta/página tal como está implementada hoy — no la
intención original de los specs en `docs/superpowers/specs/`. Donde el
código se desvió de un spec, o donde el frontend y el backend real
(`docs/backend/`) no coinciden, se anota explícitamente en el `flujo.md`
o `notas.md` de la unidad afectada en vez de inventar un comportamiento
que no existe.

## Unidades

| Unidad | Ruta(s) | Descripción |
|---|---|---|
| [`auth`](./auth/) | `/login`, `/registro` | Login y registro (un solo formulario, dos rutas). |
| [`smashzone-3d`](./smashzone-3d/) | `/` | Landing 3D pública + catálogo + carrito de extras + reserva + pago Culqi + "Mis reservas" del cliente. |
| [`perfil`](./perfil/) | `/perfil`, `/?perfil=1` | Cuenta propia: ver/editar datos, cambiar contraseña, cerrar sesión. |
| [`dashboard-negocio`](./dashboard-negocio/) | `/admin`, `/admin#catalogo` | Métricas de negocio (Admin) + CRUD de catálogo (salas/paquetes/inventario). |
| [`dashboard-usuarios`](./dashboard-usuarios/) | `/admin/usuarios`, `/admin/usuarios/:id`, `/admin/usuarios#reservas`, `/admin/sesiones` | Directorio de usuarios (Admin) + gestión operativa de reservas (Admin y Staff). |

## Cross-cutting (no repetido por unidad)

- **Capa de API — dos clientes HTTP distintos, a propósito:**
  `api/http.ts` (`get`/`post`/`put`, usado por `api/auth.ts` y
  `api/admin.ts`) y `api/engine.ts` (`tryFetchLive`, usado por
  `api/salas.ts`, `api/paquetes.ts`, `api/inventario.ts`,
  `api/reservas.ts`, `api/pagos.ts`). Ambos leen el mismo token
  (`localStorage['smashzone.token']`) y disparan el mismo
  `notifyUnauthorized()` en un 401 con sesión activa, pero solo
  `api/engine.ts` sabe simular localmente (ver el punto siguiente).
  `API_ORIGIN`/`VITE_API_URL` por defecto `http://localhost:5021`.
- **Simulador local opcional (`api/engine.ts`), solo con
  `VITE_ENABLE_MOCK=true`:** `tryFetchLive` intenta siempre la llamada
  real primero; solo cuando el modo mock está activo deja de intentarla
  (`mockEnabled` cortocircuita antes del `fetch`) y cada módulo de
  `api/*.ts` cae a una base de datos en `localStorage`
  (`loadDb`/`saveDb`) que **reimplementa en TypeScript** buena parte de
  las reglas de negocio del backend (solapamiento de horarios, stock,
  transiciones de estado de reserva, cálculo de monto). Es deliberado
  para prototipos aislados sin backend corriendo, pero significa que esa
  lógica vive duplicada y puede desincronizarse de la real — ver
  "Gaps conocidos".
- **Auth global:** `context/AuthProvider.tsx` guarda el usuario y el JWT
  en `localStorage` (`smashzone.usuario`, `smashzone.token`), expone
  `login`/`logout`/`hasRole`/`setUsuario` vía `context/useAuth.ts`.
  Heartbeat cada 60s (`POST /api/auth/heartbeat`) mientras haya sesión,
  silencioso ante error. Un 401 en cualquier request con token activo
  dispara `logout()` automático (`setUnauthorizedHandler`, registrado por
  el propio `AuthProvider`).
- **Guards de ruta:** `router/guards.tsx` — `RequireAuth` (sin sesión →
  `/login` con `state.from`), `RequireRole` (rol insuficiente → `/perfil`,
  nunca un 403 visual), `RedirectByRole` (raíz útil por rol: `/admin` o
  `/perfil` — no usado desde `App.tsx` en la versión actual, que manda la
  raíz siempre a `smashzone-3d`).
- **Layout del panel admin:** `components/Layout.tsx` — topbar con nav
  por rol (Admin ve "Panel admin"+"Usuarios"; Staff ve solo "Reservas"),
  logout, y acceso rápido a "Ir a la landing". No se usa en `smashzone-3d`
  ni en `/login`/`/registro` — solo envuelve las rutas bajo
  `RequireAuth`+`Layout` de `App.tsx` (`perfil`, `admin*`).
- **`utils/passwordRules.ts` (`validarPasswordSegura`):** replica en JS
  las cuatro reglas de `PasswordRules.PasswordSegura` del backend (mínimo
  8 caracteres, minúscula, mayúscula, dígito), mismos mensajes en
  español. Compartido por `auth` (registro) y `perfil` (cambio de
  contraseña) para validar antes del submit.
- **Componentes puramente visuales (sin llamadas a API ni lógica de
  negocio):** `components/keltic/*` (`CustomCursor`, `Preloader`,
  `RageRoom3DStage`, `ShatterCanvas` — motor de scroll/WebGL/partículas de
  la landing 3D) y `components/ui/*` (`HammerTear`, `ShardIconLink`,
  `glass-mosaic`/`glass-panel-surface` — piezas de "vidrio" recortado que
  comparten `dashboard-negocio`/`dashboard-usuarios`, `pushpin-tear-footer`,
  `shiny-button`, `CRTWarp` — efecto CRT usado en el fondo de `perfil`) y
  `components/ui.tsx` (`Button`/`Card`/`Badge`/`Field`, usados por
  `dashboard-negocio`). Se documentan aquí una sola vez porque ninguno
  decide flujo ni valida datos — solo renderizan.

## Gaps conocidos (agregados de todas las unidades)

- ~~`VoucherDTO` del frontend no coincide con el del backend real.~~
  **Corregido:** `PagoService.CrearAsync` ahora popula `Sala`/`Paquete`/
  `FechaHoraInicio`/`FechaHoraFin` en el `VoucherDTO`. Ver
  `smashzone-3d/flujo.md` y `docs/backend/pagos/flujo.md`.
- ~~`ReservaDetalleDTO` del frontend no declara los campos de contacto que
  el backend ya expone.~~ **Corregido:** `types/api.types.ts` declara
  `emailCliente`/`telefonoCliente` y `AdminSesiones` los renderiza. Ver
  `dashboard-usuarios/flujo.md`.
- ~~Validación de fuerza de contraseña más débil en el cliente que en el
  backend.~~ **Corregido:** `src/utils/passwordRules.ts`
  (`validarPasswordSegura`) replica las cuatro reglas de
  `PasswordRules.PasswordSegura` del backend y se usa en `auth` (registro)
  y `perfil` (cambio de contraseña) antes del submit. Ver
  `auth/validacion.md` y `perfil/validacion.md`.
- **El simulador local (`api/engine.ts` + mock de `api/reservas.ts`/
  `api/pagos.ts`/etc.) duplica reglas de negocio del backend en
  TypeScript** (solapamiento de horarios, stock, transiciones de estado,
  cálculo de monto) — útil para prototipos sin backend, pero cada regla
  nueva en el backend real necesita replicarse a mano aquí para que el
  modo demo siga siendo representativo. No hay test que compare ambas
  implementaciones entre sí.
- **Dos componentes de admin viven como pestañas por hash de URL, no
  como rutas de React Router:** `DashboardCatalogo` (dentro de
  `dashboard-negocio`) y `AdminSesiones` cuando se monta vía
  `/admin/usuarios#reservas` (dentro de `dashboard-usuarios`). Un back/
  forward del navegador entre pestañas no se comporta como una navegación
  de ruta real — cambia el hash, pero el componente decide qué mostrar
  leyendo `useLocation().hash` a mano.
- **Estado muerto en `SmashZone3D.tsx`:** `staffModalOpen`/`adminTab`
  (declarados, nunca leídos ni escritos) — resto de un diseño de panel
  admin de una sola página anterior al commit `7ba62ef`. Ver
  `smashzone-3d/notas.md`.
