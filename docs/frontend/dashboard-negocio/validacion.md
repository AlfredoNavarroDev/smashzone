# Validación — dashboard-negocio

Solo en `CatalogoModal` (`DashboardCatalogo.tsx:232-375`), HTML5 nativo:

| Campo | Regla en el cliente |
|---|---|
| `Nombre` (sala/paquete/ítem) | `required`, sin `maxLength` en el input — el backend sí limita longitud vía FluentValidation (ver `docs/backend/salas/validacion.md`, `paquetes/validacion.md`, `inventario/validacion.md`). |
| `Capacidad máxima` (sala) | `type="number" min={1}`, `required` |
| `Precio` (paquete/ítem) | `type="number" min={0} step="0.01"`, `required` |
| `Duración (minutos)` / `Máx. participantes` / `Cantidad de ítems estándar` (paquete) | `type="number" min` según corresponda, `required` |
| `Categoría` (ítem) | `required`, texto libre — el backend tampoco restringe a un enum fijo de categorías (ver `docs/backend/inventario/README.md`) |
| `Stock disponible` (ítem) | `type="number" min={0}`, `required` |

Los límites de longitud de texto (`Nombre`, `Descripción`) no se replican
en el cliente — un nombre muy largo pasa el formulario y recién lo
rechaza el backend.
