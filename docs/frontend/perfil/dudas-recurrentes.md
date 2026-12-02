# Dudas recurrentes — perfil

**P: ¿Dónde está el historial de reservas del cliente? Un commit dice
"mostrar historial de reservas del cliente" en `perfil`.**
R: Hoy vive en la pestaña "3. Mis Reservas" de `smashzone-3d`
(`SmashZone3D.tsx`, sub-vista `mis-reservas`), no en `Perfil.tsx`. El
commit `9718d14` lo introdujo ahí, pero el rediseño posterior
(`b469cb1`, `7ba62ef`) movió el historial a la experiencia 3D del
cliente y dejó `Perfil.tsx` enfocado solo en datos de cuenta y
contraseña. Si buscas la tabla de reservas de un cliente partiendo de
esta página, no la vas a encontrar aquí.

**P: ¿Por qué un `Cliente` nunca ve `/perfil` como página completa?**
R: Por diseño: `Perfil.tsx:108` redirige a `/?perfil=1` para que el
`Cliente` vea su perfil como modal sobre la landing 3D en vez de salir de
ella. Solo `Admin`/`Staff` (que no tienen la landing 3D como home) ven la
versión de página completa dentro de `Layout`.

**P: ¿Hace falta escribir la contraseña actual dos veces o confirmar la
nueva al cambiarla?**
R: No. El formulario de cambio de contraseña solo pide "actual" y
"nueva", sin campo de confirmación — a diferencia del registro
(`auth`), que sí pide confirmar. Tampoco hay chequeo de que la nueva sea
distinta de la actual, ni en el cliente ni en el backend.
