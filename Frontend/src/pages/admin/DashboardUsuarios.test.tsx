import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import * as admin from '../../api/admin'
import { AuthContext, type AuthContextValue } from '../../context/authContext'
import type { Usuario } from '../../api/types'
import DashboardUsuarios from './DashboardUsuarios'

vi.mock('../../api/admin')

const yo: Usuario = {
  id: 'admin-1', nombre: 'Admin', apellido: 'Uno', email: 'admin@x.com', telefono: null,
  documentoIdentidad: null, rol: 'Admin', activo: true, fechaRegistro: null,
}

function ctx(): AuthContextValue {
  return {
    usuario: yo, isAuthenticated: true, login: async () => yo, logout: () => {}, setUsuario: () => {},
    hasRole: () => true,
  }
}

function renderEn(path: string) {
  return render(
    <AuthContext.Provider value={ctx()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/usuarios/:id?" element={<DashboardUsuarios />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  )
}

describe('DashboardUsuarios', () => {
  it('al abrir con un id en la ruta, filtra el directorio por el email de ese usuario', async () => {
    vi.mocked(admin.resumenUsuarios).mockResolvedValue({
      totalRegistrados: 1, habilitados: 1, deshabilitados: 0, onlineAhora: 0, activos7Dias: 0,
      porRol: [], registrosPorDia: [],
    })
    vi.mocked(admin.listarRoles).mockResolvedValue([])
    vi.mocked(admin.obtenerUsuario).mockResolvedValue({
      id: 'usr-client-003', nombre: 'Ana', apellido: 'García', email: 'ana.garcia@x.com',
      telefono: null, idRol: 1, rol: 'Cliente', activo: true, online: false,
      fechaRegistro: null, ultimoAcceso: null, ultimaActividad: null,
    })
    vi.mocked(admin.listarUsuarios).mockResolvedValue({ items: [], total: 0, pagina: 1, tamanoPagina: 10 })

    renderEn('/admin/usuarios/usr-client-003')

    expect(await screen.findByLabelText('Buscar usuarios')).toHaveValue('ana.garcia@x.com')
  })
})
