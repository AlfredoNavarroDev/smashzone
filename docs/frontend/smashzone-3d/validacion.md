# Validación — smashzone-3d

Casi toda la validación real de la reserva vive en el backend (ver
`docs/backend/reservas/validacion.md`). En el cliente:

| Campo / control | Regla en el cliente |
|---|---|
| Cámara / Paquete | Debe haber una selección (`selectedSalaId`/`selectedPaqueteId` ≠ 0) antes de enviar; si falta, banner de error — no es una validación de formulario, es un chequeo manual en `handleCrearReserva`. |
| Número de participantes | `ReservationPeoplePicker` (`pages/client/ReservationControls.tsx:251-260`) solo permite +/-, acotado a `[1, cupoMaximoPermitido]` — no hay input de texto libre, así que no es representable un valor fuera de rango. `cupoMaximoPermitido = min(sala.capacidadMaxima, paquete.maxParticipantes)` se recalcula cada vez que cambia la sala o el paquete. |
| Fecha / hora | `ReservationDatePicker` deshabilita días anteriores a hoy (`date < today`, `ReservationControls.tsx:150`) — único filtro; no hay chequeo de hora dentro del día ni de franja horaria. |
| Solapamiento (`solapamientoDetectado`) | Solo informativo: muestra un banner si la sala/horario coincide con una reserva propia ya cargada, pero **no bloquea el envío** — el usuario puede enviar igual y recibir el `409` real del backend. Además solo compara contra `reservas` ya cargadas en el cliente (las del usuario actual), no contra todas las reservas del sistema — el backend sí valida contra cualquier reserva de esa sala, de cualquier cliente. |
| Notas especiales | Sin límite ni validación en el cliente; el backend sí exige `MaximumLength(500)` (`docs/backend/reservas/validacion.md`) — un texto más largo pasa el formulario y recién se corta en el `400` del backend. |

Ninguna de estas reglas de cliente reemplaza a las del backend — todas
son UX (evitar un viaje de red obviamente inútil), no la fuente de verdad.
