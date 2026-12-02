using Backend.DTOs;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

/// <summary>
/// Reportes agregados para el dashboard de Admin (ingresos, demanda de paquetes, horas pico).
/// <c>desde</c>/<c>hasta</c> son opcionales; si se omiten, el servicio no acota el rango.
/// </summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/reportes")]
public class ReportesController(IReportesService reportes) : ControllerBase
{
    [HttpGet("ingresos-por-mes")]
    public async Task<ActionResult<List<IngresoMesDTO>>> IngresosPorMes([FromQuery] DateTime? desde, [FromQuery] DateTime? hasta) =>
        await reportes.IngresosPorMesAsync(desde, hasta);

    [HttpGet("paquete-mas-demandado")]
    public async Task<ActionResult<List<PaqueteDemandaDTO>>> PaqueteMasDemandado([FromQuery] DateTime? desde, [FromQuery] DateTime? hasta) =>
        await reportes.PaqueteMasDemandadoAsync(desde, hasta);

    [HttpGet("horas-pico")]
    public async Task<ActionResult<List<HoraPicoDTO>>> HorasPico([FromQuery] DateTime? desde, [FromQuery] DateTime? hasta) =>
        await reportes.HorasPicoAsync(desde, hasta);
}
