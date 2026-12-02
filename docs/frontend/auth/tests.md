# Tests — auth

`pages/auth/Login.test.tsx` (mockea `login`/`registro` vía
`AuthContext.Provider` y `vi.spyOn(authApi, 'registro')`):

- Muestra el mensaje de error (`role="alert"`) cuando `login` rechaza con
  "Credenciales inválidas."
- Un `Admin` que inicia sesión termina en "panel admin" (`/admin`).
- Un `Cliente` sin selección previa de compra vuelve a "cámaras" de la
  landing (`purchaseStep` no viene en el estado de navegación).
- Un `Cliente` que sí traía `purchaseStep: 'reservar'` y un
  `purchaseDraft` completo conserva sala/paquete/extras y abre
  directamente "reservar" al volver a la landing.
- El botón "Regístrate" despliega los campos de registro habilitados
  (`Nombre`, `Apellido`, `Teléfono`, `Confirmar contraseña`) y
  "Inicia sesión" los vuelve a deshabilitar sin perder el modo login.
- Registrarse llama a `authApi.registro` con los datos exactos del
  formulario (`telefono: undefined` si se dejó vacío), luego a `login`
  con el mismo email/password, y termina en "cámaras" de la landing.

`src/utils/passwordRules.test.ts` cubre `validarPasswordSegura` en
aislamiento (longitud, minúscula, mayúscula, dígito) — el helper que
`Login.tsx` usa en el submit de registro (ver `validacion.md`).

No hay test de integración HTTP para `auth.ts` dentro de esta carpeta —
ver `docs/frontend/README.md` para los tests de `api/auth.ts` (capa
compartida).
