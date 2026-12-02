using Backend.DTOs;
using Backend.Infrastructure;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

/// <summary>
/// Registra el pago de una reserva (tarjeta vía Culqi, o manual para Staff/Admin) y
/// confirma la reserva asociada. Ver <see cref="IPagoService.CrearAsync"/> para las reglas.
/// </summary>
[ApiController]
[Authorize]
[Route("api/pagos")]
public class PagosController(IPagoService pagos) : ControllerBase
{
    [HttpPost]
    public async Task<ActionResult<VoucherDTO>> Crear(CrearPagoDTO dto)
    {
        // El flag Staff/Admin habilita en el servicio la rama de pago manual
        // (sin pasarela); un cliente normal solo puede pagar con tarjeta.
        var voucher = await pagos.CrearAsync(dto, User.GetUserId(), User.IsInRole("Staff") || User.IsInRole("Admin"));
        return StatusCode(StatusCodes.Status201Created, voucher);
    }
}
