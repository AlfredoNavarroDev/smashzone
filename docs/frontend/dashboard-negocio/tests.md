# Tests — dashboard-negocio

`pages/admin/DashboardCatalogo.test.tsx` (stub de `fetch` simulando las
rutas reales de `salas`, con datos sembrados por `loadDb()` del
simulador):

- Muestra las salas del catálogo al cargar.
- Permite crear una sala nueva y verla aparecer en la tabla.
- Permite editar el nombre de una sala existente.
- Desactiva una sala cuando se confirma el diálogo nativo; no cambia nada
  si se cancela la confirmación.
- Muestra un error (`role="alert"`) si falla la carga de salas.
- Cambiar a la pestaña "Paquetes" lista los paquetes; cambiar a
  "Inventario" lista los ítems — ambos desde el mismo `Promise.all`
  inicial, no un fetch por pestaña.

No hay test para `DashboardNegocio.tsx`/`ResumenNegocio` (gráficos de
ingresos, paquete líder, hora pico) en este repo.
