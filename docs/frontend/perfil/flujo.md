# Flujo — perfil

## Vistas internas (`vista`, `Perfil.tsx:61`)

Un solo componente con tres sub-vistas por estado local, sin sub-rutas:
`'datos'` (lectura), `'editar'` (formulario de nombre/apellido/teléfono),
`'clave'` (formulario de cambio de contraseña). `cambiarVista` resetea
los campos del formulario que no corresponden a la vista destino
(`Perfil.tsx:68-73`) para no dejar basura de un intento anterior.

## Guardar datos (`guardar`, línea 75-90)

`authApi.actualizarPerfil({ ...datos, telefono: datos.telefono || null })`
→ `PUT /api/usuarios/me` (`docs/backend/usuarios/README.md`). Al tener
éxito, `setUsuario(u)` actualiza también el `AuthContext` global (no solo
el estado local de esta página) con la respuesta del backend — así el
nombre mostrado en otras partes de la app (navbar, etc.) queda
sincronizado sin un segundo fetch.

## Cambiar contraseña (`cambiarPwd`, línea 92-106)

`authApi.cambiarPassword(pwd.actual, pwd.nueva)` → `PUT /api/usuarios/me/password`.
El backend no exige que la nueva contraseña sea distinta de la actual
(`docs/backend/usuarios/validacion.md`) y el cliente tampoco lo valida —
mismo hueco en ambos lados, no es una regresión del frontend.

## Cerrar sesión

Dos entradas al mismo `logout()` del `AuthProvider`: el botón de volver
(cuando no es Admin, `Perfil.tsx:134-137`) y, para Admin, el ícono
"Volver al panel" no cierra sesión — el logout de Admin vive en
`Layout.tsx` (cross-cutting), no en esta página.

## `ClientProfileOverlay`

Portal (`createPortal` a `document.body`) con trampa de foco manual
(`Tab`/`Shift+Tab` cicla dentro del diálogo) y `Escape` para cerrar
(`ClientProfileOverlay.tsx:16-32`). Guarda y restaura el foco previo y el
`overflow` del `<body>` al desmontar. No pide ni transforma datos de
perfil — delega todo a `<Perfil embedded onClose={onClose} />`.
