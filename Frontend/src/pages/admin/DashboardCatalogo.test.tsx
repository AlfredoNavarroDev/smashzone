import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest'
import * as salasApi from '../../api/salas'
import { loadDb } from '../../api/engine'
import DashboardCatalogo from './DashboardCatalogo'

beforeEach(() => {
  localStorage.clear()
  const db = loadDb()
  vi.stubGlobal('fetch', vi.fn(async (url: string, options?: RequestInit) => {
    const path = new URL(url).pathname
    const body = options?.body ? JSON.parse(options.body as string) : null
    const method = options?.method ?? 'GET'
    let result: unknown
    if (path === '/api/salas' && method === 'GET') result = db.salas
    else if (path === '/api/paquetes' && method === 'GET') result = db.paquetes
    else if (path === '/api/inventario' && method === 'GET') result = db.inventario
    else if (path === '/api/salas' && method === 'POST') {
      result = { id: Math.max(...db.salas.map(s => s.id)) + 1, ...body, activa: true }
      db.salas.push(result as typeof db.salas[number])
    } else if (/^\/api\/salas\/\d+$/.test(path) && method === 'PUT') {
      const sala = db.salas.find(s => s.id === Number(path.split('/').at(-1)))!
      Object.assign(sala, body)
      result = sala
    } else if (/^\/api\/salas\/\d+\/estado$/.test(path) && method === 'PUT') {
      const sala = db.salas.find(s => s.id === Number(path.split('/')[3]))!
      sala.activa = body.activo
      result = sala
    } else throw new Error(`Ruta de prueba inesperada: ${method} ${path}`)
    return { ok: true, status: 200, json: async () => result }
  }))
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('DashboardCatalogo', () => {
  it('muestra las salas del catálogo al cargar', async () => {
    render(<DashboardCatalogo />)

    expect(await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')).toBeInTheDocument()
    expect(screen.getByText('CÁMARA 02 // OFICINA CORPORATIVA')).toBeInTheDocument()
  })

  it('permite crear una nueva sala', async () => {
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')

    await user.click(screen.getByRole('button', { name: 'Nueva sala' }))
    await user.type(screen.getByLabelText('Nombre'), 'CÁMARA 05 // ZONA TEST')
    await user.type(screen.getByLabelText('Capacidad máxima'), '5')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('CÁMARA 05 // ZONA TEST')).toBeInTheDocument()
  })

  it('permite editar una sala existente', async () => {
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    const fila = (await screen.findByText('CÁMARA 02 // OFICINA CORPORATIVA')).closest('tr')!

    await user.click(within(fila).getByRole('button', { name: 'Editar' }))
    const nombre = screen.getByLabelText('Nombre')
    await user.clear(nombre)
    await user.type(nombre, 'CÁMARA 02 // RENOMBRADA')
    await user.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('CÁMARA 02 // RENOMBRADA')).toBeInTheDocument()
  })

  it('desactiva una sala cuando se confirma', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    const fila = (await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')).closest('tr')!

    await user.click(within(fila).getByRole('button', { name: 'Desactivar' }))

    expect(await screen.findByText('Inactiva')).toBeInTheDocument()
  })

  it('no cambia el estado si se cancela la confirmación', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    const fila = (await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')).closest('tr')!

    await user.click(within(fila).getByRole('button', { name: 'Desactivar' }))

    expect(within(fila).getByText('Activa')).toBeInTheDocument()
  })

  it('muestra un error si falla la carga de salas', async () => {
    vi.spyOn(salasApi, 'listarSalas').mockRejectedValueOnce(new Error('No se pudo conectar.'))
    render(<DashboardCatalogo />)

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar.')
  })

  it('cambia a la pestaña Paquetes y lista los paquetes', async () => {
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')

    await user.click(screen.getByRole('tab', { name: 'Paquetes' }))

    expect(await screen.findByText('RAGE STARTER // SPARK')).toBeInTheDocument()
  })

  it('cambia a la pestaña Inventario y lista los ítems', async () => {
    const user = userEvent.setup()
    render(<DashboardCatalogo />)
    await screen.findByText('CÁMARA 01 // BÚNKER NUCLEAR')

    await user.click(screen.getByRole('tab', { name: 'Inventario' }))

    expect(await screen.findByText('Botellas de Cristal Templado (x12)')).toBeInTheDocument()
  })
})
