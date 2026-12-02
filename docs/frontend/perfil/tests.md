# Tests — perfil

`pages/perfil/Perfil.test.tsx`:

- El botón "Cerrar sesión" llama a `logout()` del `AuthContext` una sola
  vez.
- Un `Cliente` que navega directo a `/perfil` (sin `embedded`) es
  redirigido a la landing (`/`) en vez de ver la página completa.
- La vista embebida (`embedded`) no monta el fondo `CRTWarp` de pantalla
  completa (`.perfil-background` ausente) ni duplica la imagen de avatar
  en la navegación — solo la pieza principal de vidrio la incluye.
- `cambiarPwd` rechaza una contraseña nueva sin mayúscula (vía
  `validarPasswordSegura`) y muestra el mensaje de error específico sin
  llegar a llamar a `authApi.cambiarPassword` — ver `validacion.md`.

No hay test para `guardar` (el submit de datos de perfil) ni para
`ClientProfileOverlay` (trampa de foco, `Escape`) en este archivo.
