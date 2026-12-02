# Dudas recurrentes — auth

**P: ¿Por qué `Registro.tsx` tiene 5 líneas y no un formulario propio?**
R: Porque reutiliza `Login` con `initialMode="register"`
(`pages/auth/Registro.tsx:1-5`). Es la misma pantalla, el mismo estado y
la misma lógica de envío; solo cambia qué modo arranca activo.

**P: Después de registrarse, ¿por qué se ve una segunda llamada de red a
login si el registro ya "creó" al usuario?**
R: Porque `POST /api/auth/registro` no devuelve un token, solo
`201 + UsuarioDTO` (`docs/backend/auth/README.md`). El frontend necesita
el JWT para tener sesión, así que llama a `login(email, password)`
inmediatamente después de registrar (`Login.tsx:52-54`) — dos requests
HTTP por un registro exitoso, no una.

**P: Si el login falla por contraseña incorrecta o por email inexistente,
¿el mensaje es distinto?**
R: No, y es deliberado del lado del backend
(`docs/backend/auth/flujo.md`: "no revelar si el email existe"). El
frontend no agrega ni quita matices: muestra `err.message` tal cual
llega (`Login.tsx:64-66`), así que el mismo texto genérico cubre ambos
casos. Sí cambia el mensaje si la cuenta existe pero está deshabilitada —
ese caso el backend expone a propósito.

**P: ¿Por qué el campo de contraseña de registro no avisa si falta una
mayúscula o un número, si el backend sí lo exige?**
R: El input solo valida `minLength={8}` en el cliente
(`Login.tsx:112`) — no replica la regla completa `PasswordSegura` del
backend. Ver `validacion.md` para el detalle y por qué no es un bug de
runtime (el backend sigue rechazando con `400`, solo que recién en el
submit).
