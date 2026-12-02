using Backend.DTOs;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

/// <summary>
/// Catálogo de ítems extra (inventario de Bloque 3). Lectura pública para que el
/// frontend pueda mostrar el catálogo sin login; las mutaciones exigen rol Admin.
/// </summary>
[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/inventario")]
public class InventarioController(IInventarioService inventario) : ControllerBase
{
    // AllowAnonymous override del [Authorize(Roles = "Admin")] de la clase: listar/ver
    // el catálogo es información pública, solo crear/editar/activar requiere Admin.
    [HttpGet, AllowAnonymous]
    public async Task<ActionResult<List<ItemExtraDTO>>> Listar([FromQuery] string? categoria, [FromQuery] bool? activo) =>
        await inventario.ListarAsync(categoria, activo);

    [HttpGet("{id:int}"), AllowAnonymous]
    public async Task<ActionResult<ItemExtraDTO>> Obtener(int id) => await inventario.ObtenerAsync(id);

    [HttpPost]
    public async Task<ActionResult<ItemExtraDTO>> Crear(CrearItemExtraDTO dto)
    {
        var creado = await inventario.CrearAsync(dto);
        return CreatedAtAction(nameof(Obtener), new { id = creado.Id }, creado);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ItemExtraDTO>> Actualizar(int id, ActualizarItemExtraDTO dto) => await inventario.ActualizarAsync(id, dto);

    [HttpPut("{id:int}/estado")]
    public async Task<ActionResult<ItemExtraDTO>> CambiarEstado(int id, CambiarEstadoDTO dto) => await inventario.CambiarEstadoAsync(id, dto.Activo);
}
