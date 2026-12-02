# Notas — dashboard-negocio

## Dependencias

- Consume `api/reportes.ts` (`ResumenNegocio`) y `api/salas.ts` /
  `api/paquetes.ts` / `api/inventario.ts` (`DashboardCatalogo`).
- Usa `components/ui/glass-mosaic` y `components/ui/glass-panel-surface`
  (decorativos, cross-cutting) y `pages/admin/AdminSectionNav` (nav de
  pestañas compartida con `dashboard-usuarios`).

## Notas

- `DashboardCatalogo.tsx` lee el token con una constante local
  (`TOKEN_KEY = 'smashzone.token'`, línea 12-15) en vez de reusar
  `tokenStorage` de `api/http.ts` — misma clave de `localStorage`, dos
  formas distintas de leerla en el código. No causa bug mientras ambas
  claves coincidan, pero es una duplicación que una futura rotación del
  nombre de la clave rompería en un solo lugar sin avisar en el otro.
- Los tres reportes de `ResumenNegocio` nunca usan los parámetros
  `desde`/`hasta` que el backend sí acepta (`docs/backend/reportes/
  README.md`) — el filtrado "6/12 meses" es puramente de presentación
  sobre datos ya traídos completos. No es un bug, pero significa que a
  medida que crezca el histórico de reservas, cada refresco de 30s trae
  cada vez más datos sin necesidad.
