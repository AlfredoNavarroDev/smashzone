# Tests — dashboard-usuarios

`pages/admin/DashboardUsuarios.test.tsx`:

- Al abrir la ruta con un `:id` en la URL, el directorio se precarga con
  el email de ese usuario en el buscador (mockeando
  `admin.obtenerUsuario`/`listarUsuarios`/`resumenUsuarios`/`listarRoles`).

`pages/admin/AdminSesiones.test.tsx`:

- El nombre del cliente en cada fila enlaza a
  `/admin/usuarios/{idCliente}` (verificado con `reservasApi.listarReservas`
  mockeado y un solo registro de prueba).
- La columna "Cliente & Contacto" muestra `emailCliente` y
  `telefonoCliente` cuando la reserva los trae — ver `flujo.md`.

No hay test para las acciones "Cobrar Caja" / "Iniciar Sala" / "Finalizar"
(llamadas a `procesarPago`/`cambiarEstadoReserva`) ni para los filtros,
debounce de búsqueda o paginación del directorio.
