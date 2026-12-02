# Dudas recurrentes — dashboard-usuarios

**P: ¿Por qué no puedo cambiarme el rol ni deshabilitarme a mí mismo
desde el directorio, si soy Admin?**
R: Es un bloqueo solo del cliente (`esYo`, `DashboardUsuarios.tsx:208`) —
el backend no impide que un Admin se cambie su propio rol o estado
(`docs/backend/admin-usuarios/README.md` no documenta esa restricción).
Si se necesitara hacerlo, tocaría pasar por otra cuenta Admin o por la
API directamente.

**P: ¿"Cobrar Caja" permite registrar que el cliente no pagó?**
R: No. El botón siempre manda `exitoso: true` — cubre solo el camino
feliz de un cobro en efectivo confirmado por el operador antes del clic.
Un pago manual rechazado no tiene botón propio en esta UI, aunque el
backend sí acepta `exitoso: false` para ese caso
(`docs/backend/pagos/flujo.md`).

**P: La tabla de reservas dice "Cliente & Contacto" pero no veo teléfono
ni correo, ¿falta cargar algo?**
R: No es un problema de carga — el tipo `ReservaDetalleDTO` del frontend
nunca declaró los campos `emailCliente`/`telefonoCliente` que el backend
sí añadió (commit `c8d135c`). La tabla solo puede mostrar lo que el tipo
declara. Ver `flujo.md` y `notas.md`.

**P: ¿Por qué `/admin/sesiones` existe si `/admin/usuarios#reservas` ya
muestra lo mismo?**
R: Son la misma pantalla (`AdminSesiones`) montada en dos puntos para dos
audiencias distintas: `/admin/sesiones` es la entrada de `Staff` (que no
tiene acceso al directorio de usuarios); `/admin/usuarios#reservas` es la
pestaña equivalente dentro del panel de `Admin`. Un `Admin` que visita
`/admin/sesiones` es redirigido automáticamente a la segunda
(`ReservasOperativas`, `App.tsx:15-18`).
