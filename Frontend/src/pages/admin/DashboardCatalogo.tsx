import { useCallback, useEffect, useState } from 'react'
import { X } from 'lucide-react'
import * as salasApi from '../../api/salas'
import * as paquetesApi from '../../api/paquetes'
import * as inventarioApi from '../../api/inventario'
import type { ItemExtraDTO, PaqueteDTO, SalaDTO } from '../../types/api.types'
import { Badge, Button, Card, Field } from '../../components/ui'
import './DashboardCatalogo.css'

type Tab = 'salas' | 'paquetes' | 'inventario'

const TOKEN_KEY = 'smashzone.token'
function token() {
  return localStorage.getItem(TOKEN_KEY) || null
}

type ModalState =
  | { tipo: 'salas'; modo: 'crear' }
  | { tipo: 'salas'; modo: 'editar'; registro: SalaDTO }
  | { tipo: 'paquetes'; modo: 'crear' }
  | { tipo: 'paquetes'; modo: 'editar'; registro: PaqueteDTO }
  | { tipo: 'inventario'; modo: 'crear' }
  | { tipo: 'inventario'; modo: 'editar'; registro: ItemExtraDTO }

const TITULOS: Record<Tab, string> = {
  salas: 'Salas',
  paquetes: 'Paquetes',
  inventario: 'Inventario',
}

export default function DashboardCatalogo() {
  const [tab, setTab] = useState<Tab>('salas')
  const [salas, setSalas] = useState<SalaDTO[]>([])
  const [paquetes, setPaquetes] = useState<PaqueteDTO[]>([])
  const [inventario, setInventario] = useState<ItemExtraDTO[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)
  const [modal, setModal] = useState<ModalState | null>(null)

  const cargar = useCallback(async () => {
    setCargando(true)
    try {
      const [s, p, i] = await Promise.all([
        salasApi.listarSalas(),
        paquetesApi.listarPaquetes(),
        inventarioApi.listarInventario(),
      ])
      setSalas(s)
      setPaquetes(p)
      setInventario(i)
      setError('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.')
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void cargar()
  }, [cargar])

  async function onToggleEstadoSala(s: SalaDTO) {
    if (!confirm(`¿Seguro que deseas ${s.activa ? 'desactivar' : 'activar'} "${s.nombre}"?`)) return
    try {
      await salasApi.cambiarEstadoSala(s.id, !s.activa, token())
      await cargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el estado.')
    }
  }

  async function onToggleEstadoPaquete(p: PaqueteDTO) {
    if (!confirm(`¿Seguro que deseas ${p.activo ? 'desactivar' : 'activar'} "${p.nombre}"?`)) return
    try {
      await paquetesApi.cambiarEstadoPaquete(p.id, !p.activo, token())
      await cargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el estado.')
    }
  }

  async function onToggleEstadoItem(i: ItemExtraDTO) {
    if (!confirm(`¿Seguro que deseas ${i.activo ? 'desactivar' : 'activar'} "${i.nombre}"?`)) return
    try {
      await inventarioApi.cambiarEstadoInventario(i.id, !i.activo, token())
      await cargar()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cambiar el estado.')
    }
  }

  return (
    <div className="catalogo-page">
      {error && <p role="alert" className="form-error">{error}</p>}

      <header className="catalogo-heading">
        <span className="catalogo-eyebrow">GESTIÓN DEL CATÁLOGO</span>
        <h1>Catálogo SmashZone</h1>
        <p>Administra las salas, los paquetes y los objetos disponibles para reservar.</p>
      </header>

      <div className="catalogo-tabs" role="tablist" aria-label="Catálogo">
        {(['salas', 'paquetes', 'inventario'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-label={TITULOS[t]}
            aria-selected={tab === t}
            className={tab === t ? 'is-active' : ''}
            onClick={() => setTab(t)}
          >
            <span>{TITULOS[t]}</span><strong aria-hidden="true">{t === 'salas' ? salas.length : t === 'paquetes' ? paquetes.length : inventario.length}</strong>
          </button>
        ))}
      </div>

      {tab === 'salas' && (
        <Card className="catalogo-card">
          <div className="catalogo-card-header">
            <div><span className="catalogo-eyebrow">ESPACIOS</span><h2>Salas</h2><p>Controla los espacios y su disponibilidad.</p></div>
            <Button onClick={() => setModal({ tipo: 'salas', modo: 'crear' })}>Nueva sala</Button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Nombre</th><th>Capacidad</th><th>Descripción</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {salas.map((s) => (
                  <tr key={s.id}>
                    <td>{s.nombre}</td>
                    <td>{s.capacidadMaxima}</td>
                    <td>{s.descripcion || '—'}</td>
                    <td><Badge tone={s.activa ? 'good' : 'bad'}>{s.activa ? 'Activa' : 'Inactiva'}</Badge></td>
                    <td className="catalogo-row-actions">
                      <Button variant="ghost" onClick={() => setModal({ tipo: 'salas', modo: 'editar', registro: s })}>Editar</Button>
                      <Button variant={s.activa ? 'danger' : 'ghost'} onClick={() => onToggleEstadoSala(s)}>
                        {s.activa ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {!cargando && salas.length === 0 && <tr><td colSpan={5}>No hay salas registradas.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'paquetes' && (
        <Card className="catalogo-card">
          <div className="catalogo-card-header">
            <div><span className="catalogo-eyebrow">EXPERIENCIAS</span><h2>Paquetes</h2><p>Define precios, duración y capacidad.</p></div>
            <Button onClick={() => setModal({ tipo: 'paquetes', modo: 'crear' })}>Nuevo paquete</Button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Nombre</th><th>Precio</th><th>Duración</th><th>Máx. participantes</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {paquetes.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nombre}</td>
                    <td>S/ {p.precio.toFixed(2)}</td>
                    <td>{p.duracionMinutos} min</td>
                    <td>{p.maxParticipantes}</td>
                    <td><Badge tone={p.activo ? 'good' : 'bad'}>{p.activo ? 'Activo' : 'Inactivo'}</Badge></td>
                    <td className="catalogo-row-actions">
                      <Button variant="ghost" onClick={() => setModal({ tipo: 'paquetes', modo: 'editar', registro: p })}>Editar</Button>
                      <Button variant={p.activo ? 'danger' : 'ghost'} onClick={() => onToggleEstadoPaquete(p)}>
                        {p.activo ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {!cargando && paquetes.length === 0 && <tr><td colSpan={6}>No hay paquetes registrados.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'inventario' && (
        <Card className="catalogo-card">
          <div className="catalogo-card-header">
            <div><span className="catalogo-eyebrow">OBJETOS</span><h2>Inventario</h2><p>Gestiona existencias y precios unitarios.</p></div>
            <Button onClick={() => setModal({ tipo: 'inventario', modo: 'crear' })}>Nuevo ítem</Button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Nombre</th><th>Categoría</th><th>Precio unitario</th><th>Stock</th><th>Estado</th><th>Acciones</th></tr>
              </thead>
              <tbody>
                {inventario.map((i) => (
                  <tr key={i.id}>
                    <td>{i.nombre}</td>
                    <td>{i.categoria}</td>
                    <td>S/ {i.precioUnitario.toFixed(2)}</td>
                    <td>{i.stockDisponible}</td>
                    <td><Badge tone={i.activo ? 'good' : 'bad'}>{i.activo ? 'Activo' : 'Inactivo'}</Badge></td>
                    <td className="catalogo-row-actions">
                      <Button variant="ghost" onClick={() => setModal({ tipo: 'inventario', modo: 'editar', registro: i })}>Editar</Button>
                      <Button variant={i.activo ? 'danger' : 'ghost'} onClick={() => onToggleEstadoItem(i)}>
                        {i.activo ? 'Desactivar' : 'Activar'}
                      </Button>
                    </td>
                  </tr>
                ))}
                {!cargando && inventario.length === 0 && <tr><td colSpan={6}>No hay ítems registrados.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {modal && (
        <CatalogoModal
          modal={modal}
          onClose={() => setModal(null)}
          onSaved={cargar}
          onError={(msg) => setError(msg)}
        />
      )}
    </div>
  )
}

function CatalogoModal({
  modal,
  onClose,
  onSaved,
  onError,
}: {
  modal: ModalState
  onClose: () => void
  onSaved: () => Promise<void>
  onError: (msg: string) => void
}) {
  const esEdicion = modal.modo === 'editar'

  const [nombre, setNombre] = useState(esEdicion ? modal.registro.nombre : '')
  const [descripcion, setDescripcion] = useState(
    esEdicion && modal.tipo !== 'inventario' ? (modal as { registro: SalaDTO | PaqueteDTO }).registro.descripcion ?? '' : ''
  )
  const [capacidadMaxima, setCapacidadMaxima] = useState(
    esEdicion && modal.tipo === 'salas' ? String(modal.registro.capacidadMaxima) : ''
  )
  const [precio, setPrecio] = useState(esEdicion && modal.tipo === 'paquetes' ? String(modal.registro.precio) : '')
  const [duracionMinutos, setDuracionMinutos] = useState(
    esEdicion && modal.tipo === 'paquetes' ? String(modal.registro.duracionMinutos) : ''
  )
  const [maxParticipantes, setMaxParticipantes] = useState(
    esEdicion && modal.tipo === 'paquetes' ? String(modal.registro.maxParticipantes) : ''
  )
  const [cantidadItemsEstandar, setCantidadItemsEstandar] = useState(
    esEdicion && modal.tipo === 'paquetes' ? String(modal.registro.cantidadItemsEstandar) : ''
  )
  const [categoria, setCategoria] = useState(esEdicion && modal.tipo === 'inventario' ? modal.registro.categoria : '')
  const [precioUnitario, setPrecioUnitario] = useState(
    esEdicion && modal.tipo === 'inventario' ? String(modal.registro.precioUnitario) : ''
  )
  const [stockDisponible, setStockDisponible] = useState(
    esEdicion && modal.tipo === 'inventario' ? String(modal.registro.stockDisponible) : ''
  )
  const [guardando, setGuardando] = useState(false)

  async function onSubmit() {
    setGuardando(true)
    try {
      const tkn = token()
      if (modal.tipo === 'salas') {
        const dto = { nombre, capacidadMaxima: Number(capacidadMaxima), descripcion: descripcion || null }
        if (modal.modo === 'crear') await salasApi.crearSala(dto, tkn)
        else await salasApi.actualizarSala(modal.registro.id, dto, tkn)
      } else if (modal.tipo === 'paquetes') {
        const dto = {
          nombre,
          descripcion: descripcion || null,
          precio: Number(precio),
          duracionMinutos: Number(duracionMinutos),
          maxParticipantes: Number(maxParticipantes),
          cantidadItemsEstandar: Number(cantidadItemsEstandar),
        }
        if (modal.modo === 'crear') await paquetesApi.crearPaquete(dto, tkn)
        else await paquetesApi.actualizarPaquete(modal.registro.id, dto, tkn)
      } else {
        const dto = { nombre, categoria, precioUnitario: Number(precioUnitario), stockDisponible: Number(stockDisponible) }
        if (modal.modo === 'crear') await inventarioApi.crearItemInventario(dto, tkn)
        else await inventarioApi.actualizarItemInventario(modal.registro.id, dto, tkn)
      }
      await onSaved()
      onClose()
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No se pudo guardar.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="catalogo-modal-overlay" role="presentation" onClick={onClose}>
      <form
        className="catalogo-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault()
          void onSubmit()
        }}
      >
        <div className="catalogo-modal-heading">
          <div><span className="catalogo-eyebrow">{modal.tipo.toUpperCase()}</span><h2>{esEdicion ? 'Editar' : 'Crear'} {modal.tipo === 'salas' ? 'sala' : modal.tipo === 'paquetes' ? 'paquete' : 'ítem'}</h2></div>
          <button type="button" className="catalogo-modal-close" aria-label="Cerrar formulario" onClick={onClose}><X size={20} /></button>
        </div>

        <Field label="Nombre">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        </Field>

        {modal.tipo === 'salas' && (
          <>
            <Field label="Capacidad máxima">
              <input type="number" min={1} value={capacidadMaxima} onChange={(e) => setCapacidadMaxima(e.target.value)} required />
            </Field>
            <Field label="Descripción">
              <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </Field>
          </>
        )}

        {modal.tipo === 'paquetes' && (
          <>
            <Field label="Descripción">
              <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
            </Field>
            <Field label="Precio">
              <input type="number" min={0} step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} required />
            </Field>
            <Field label="Duración (minutos)">
              <input type="number" min={1} value={duracionMinutos} onChange={(e) => setDuracionMinutos(e.target.value)} required />
            </Field>
            <Field label="Máx. participantes">
              <input type="number" min={1} value={maxParticipantes} onChange={(e) => setMaxParticipantes(e.target.value)} required />
            </Field>
            <Field label="Cantidad de ítems estándar">
              <input type="number" min={0} value={cantidadItemsEstandar} onChange={(e) => setCantidadItemsEstandar(e.target.value)} required />
            </Field>
          </>
        )}

        {modal.tipo === 'inventario' && (
          <>
            <Field label="Categoría">
              <input value={categoria} onChange={(e) => setCategoria(e.target.value)} required />
            </Field>
            <Field label="Precio unitario">
              <input type="number" min={0} step="0.01" value={precioUnitario} onChange={(e) => setPrecioUnitario(e.target.value)} required />
            </Field>
            <Field label="Stock disponible">
              <input type="number" min={0} value={stockDisponible} onChange={(e) => setStockDisponible(e.target.value)} required />
            </Field>
          </>
        )}

        <div className="catalogo-modal-actions">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</Button>
        </div>
      </form>
    </div>
  )
}
