# Dudas recurrentes — dashboard-negocio

**P: Cambié el selector a "12 meses" en el gráfico de ingresos, ¿eso pide
más datos al backend?**
R: No. Los tres reportes se piden completos (sin `desde`/`hasta`) una
sola vez al montar y cada 30 s; el selector de "6 meses / 12 meses"
(`periodo`) solo cambia cuántos meses de los ya traídos se grafican
(`ultimosMeses`, `DashboardNegocio.tsx:25-37`). Si el backend tuviera
mucho más de 12 meses de historia, igual se traería todo cada vez.

**P: ¿Por qué `/admin/catalogo` no muestra el catálogo directamente?**
R: Es un alias viejo que solo redirige a `/admin#catalogo`
(`App.tsx:46`) — el catálogo no tiene ruta propia, vive como pestaña por
hash dentro de `/admin`. Ver `README.md`.

**P: ¿Por qué el botón de activar/desactivar un ítem del catálogo no
tiene un endpoint de "eliminar" como alternativa?**
R: Porque el backend no lo tiene — `salas`, `paquetes` e `inventario`
son todos ciclo de vida soft a través de `estado` (ver sus README en
`docs/backend/`), sin borrado físico. El frontend no inventa un endpoint
que no existe.
