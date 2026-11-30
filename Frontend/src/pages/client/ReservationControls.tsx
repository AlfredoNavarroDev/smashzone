import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, Minus, Plus } from 'lucide-react'
import './ReservationControls.css'

type SelectOption = { value: number; label: string; detail?: string; disabled?: boolean }

function popupPosition(anchor: HTMLElement, minimumWidth: number, height: number) {
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(Math.max(rect.width, minimumWidth), window.innerWidth - 16)
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
  const below = window.innerHeight - rect.bottom - 8
  const top = below >= height || below >= rect.top
    ? rect.bottom + 7
    : Math.max(8, rect.top - height - 7)
  return { position: 'fixed' as const, top, left, width }
}

export function ReservationSelect({ label, placeholder, value, options, onChange }: {
  label: string
  placeholder: string
  value: number
  options: SelectOption[]
  onChange: (value: number) => void
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [popupStyle, setPopupStyle] = useState<ReturnType<typeof popupPosition>>()
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])
  const selected = options.find(option => option.value === value)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node) && !popupRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const openAndFocus = (index: number) => {
    if (triggerRef.current) setPopupStyle(popupPosition(triggerRef.current, 260, 290))
    setOpen(true)
    requestAnimationFrame(() => optionRefs.current[index]?.focus())
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      setOpen(false)
      rootRef.current?.querySelector<HTMLButtonElement>('.reservation-select-trigger')?.focus()
      return
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const available = options.map((option, index) => !option.disabled ? index : -1).filter(index => index >= 0)
    if (!available.length) return
    const focusedIndex = optionRefs.current.findIndex(option => option === document.activeElement)
    const current = available.indexOf(focusedIndex)
    const next = event.key === 'ArrowDown'
      ? available[(current + 1) % available.length]
      : available[(current - 1 + available.length) % available.length]
    if (open) optionRefs.current[next]?.focus()
    else openAndFocus(available.includes(options.findIndex(option => option.value === value))
      ? options.findIndex(option => option.value === value) : available[0])
  }

  return (
    <div className="reservation-control" ref={rootRef} onKeyDown={handleKeyDown}>
      <span className="keltic-label">{label}</span>
      <button ref={triggerRef} type="button" className={`reservation-select-trigger ${open ? 'is-open' : ''}`}
        aria-label={label} aria-haspopup="listbox" aria-expanded={open}
        onClick={() => {
          if (!open && triggerRef.current) setPopupStyle(popupPosition(triggerRef.current, 260, 290))
          setOpen(current => !current)
        }}>
        <span className={selected ? '' : 'is-placeholder'}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && popupStyle && createPortal(
        <div ref={popupRef} className="reservation-options" role="listbox" aria-label={label} style={popupStyle} onKeyDown={handleKeyDown}>
          {options.map((option, index) => (
            <button key={option.value} ref={element => { optionRefs.current[index] = element }}
              type="button" role="option" aria-selected={value === option.value}
              disabled={option.disabled} className={`reservation-option ${value === option.value ? 'is-selected' : ''}`}
              onClick={() => { onChange(option.value); setOpen(false) }}>
              <span className="reservation-option-mark">{value === option.value && <Check size={16} />}</span>
              <span className="reservation-option-copy"><strong>{option.label}</strong>{option.detail && <small>{option.detail}</small>}</span>
            </button>
          ))}
        </div>, document.body
      )}
    </div>
  )
}

const weekdays = ['LU', 'MA', 'MI', 'JU', 'VI', 'SÁ', 'DO']
const dateFormatter = new Intl.DateTimeFormat('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })
const monthFormatter = new Intl.DateTimeFormat('es-PE', { month: 'long', year: 'numeric' })
const toIsoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function ReservationDatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = value ? new Date(`${value}T12:00:00`) : new Date()
    return new Date(date.getFullYear(), date.getMonth(), 1)
  })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const [popupStyle, setPopupStyle] = useState<ReturnType<typeof popupPosition>>()
  const today = toIsoDate(new Date())
  const selectedDate = value ? new Date(`${value}T12:00:00`) : null
  const firstDayOffset = (visibleMonth.getDay() + 6) % 7
  const daysInMonth = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 0).getDate()

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node) && !popupRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  return (
    <div className="reservation-control" ref={rootRef} onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}>
      <span className="keltic-label">Fecha</span>
      <button ref={triggerRef} type="button" className={`reservation-date-trigger ${open ? 'is-open' : ''}`}
        aria-label={`Fecha: ${selectedDate ? dateFormatter.format(selectedDate) : 'sin seleccionar'}`} aria-expanded={open} aria-haspopup="dialog"
        onClick={() => {
          if (!open && triggerRef.current) setPopupStyle(popupPosition(triggerRef.current, 300, 330))
          setOpen(current => !current)
        }}>
        <span>{value ? value.split('-').reverse().join('/') : 'Elige una fecha'}</span>
        <CalendarDays size={19} aria-hidden="true" />
      </button>
      {open && popupStyle && createPortal(<div ref={popupRef} className="reservation-calendar" role="dialog" aria-label="Elegir fecha de reserva" style={popupStyle} onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus() } }}>
        <div className="reservation-calendar-head">
          <button type="button" aria-label="Mes anterior" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() - 1, 1))}><ChevronLeft size={18} /></button>
          <strong>{monthFormatter.format(visibleMonth)}</strong>
          <button type="button" aria-label="Mes siguiente" onClick={() => setVisibleMonth(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + 1, 1))}><ChevronRight size={18} /></button>
        </div>
        <div className="reservation-calendar-grid">
          {weekdays.map(day => <span className="reservation-weekday" key={day}>{day}</span>)}
          {Array.from({ length: firstDayOffset }, (_, index) => <span key={`empty-${index}`} />)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const date = toIsoDate(new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), index + 1))
            return <button key={date} type="button" disabled={date < today}
              className={date === value ? 'is-selected' : date === today ? 'is-today' : ''}
              aria-label={dateFormatter.format(new Date(`${date}T12:00:00`))}
              aria-pressed={date === value}
              onClick={() => { onChange(date); setOpen(false) }}>{index + 1}</button>
          })}
        </div>
        <button className="reservation-calendar-today" type="button" onClick={() => { onChange(today); setOpen(false); setVisibleMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1)) }}>IR A HOY</button>
      </div>, document.body)}
    </div>
  )
}

export function ReservationTimePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const popupRef = useRef<HTMLDivElement>(null)
  const hourListRef = useRef<HTMLDivElement>(null)
  const minuteListRef = useRef<HTMLDivElement>(null)
  const [popupStyle, setPopupStyle] = useState<ReturnType<typeof popupPosition>>()
  const parseTime = (time: string) => {
    const [hour = 19, minute = 0] = time.split(':').map(Number)
    return { hour: Number.isFinite(hour) ? hour : 19, minute: Number.isFinite(minute) ? minute : 0 }
  }
  const current = parseTime(value)
  const [draft, setDraft] = useState(() => current)
  const period = draft.hour >= 12 ? 'p.m.' : 'a.m.'
  const displayHour = (hour: number) => String(hour % 12 || 12).padStart(2, '0')

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node) && !popupRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  useEffect(() => {
    if (!open) return
    const centerSelected = (list: HTMLDivElement | null) => {
      const selected = list?.querySelector<HTMLButtonElement>('.is-selected')
      if (list && selected) list.scrollTop = selected.offsetTop - list.offsetTop - (list.clientHeight - selected.offsetHeight) / 2
    }
    centerSelected(hourListRef.current)
    centerSelected(minuteListRef.current)
  }, [open])

  const commit = () => {
    onChange(`${String(draft.hour).padStart(2, '0')}:${String(draft.minute).padStart(2, '0')}`)
    setOpen(false)
    triggerRef.current?.focus()
  }

  return <div className="reservation-control" ref={rootRef}>
    <span className="keltic-label">Hora inicio</span>
    <button ref={triggerRef} type="button" className={`reservation-date-trigger ${open ? 'is-open' : ''}`}
      aria-label={`Hora inicio: ${displayHour(current.hour)}:${String(current.minute).padStart(2, '0')} ${current.hour >= 12 ? 'p.m.' : 'a.m.'}`}
      aria-haspopup="dialog" aria-expanded={open}
      onClick={() => {
        if (!open && triggerRef.current) {
          setDraft(current)
          setPopupStyle(popupPosition(triggerRef.current, 320, 330))
        }
        setOpen(value => !value)
      }}>
      <span>{displayHour(current.hour)}:{String(current.minute).padStart(2, '0')} {current.hour >= 12 ? 'p.m.' : 'a.m.'}</span>
      <Clock3 size={19} aria-hidden="true" />
    </button>
    {open && popupStyle && createPortal(<div ref={popupRef} className="reservation-time-panel" role="dialog" aria-label="Elegir hora de inicio" style={popupStyle}
      onKeyDown={event => { if (event.key === 'Escape') { setOpen(false); triggerRef.current?.focus() } }}>
      <div className="reservation-time-heading">ELIGE UNA HORA</div>
      <div className="reservation-time-columns">
        <div className="reservation-time-column" aria-label="Horas">
          <span>HORA</span>
          <div className="reservation-time-list" ref={hourListRef}>{Array.from({ length: 12 }, (_, index) => index + 1).map(hour =>
            <button key={hour} type="button" className={Number(displayHour(draft.hour)) === hour ? 'is-selected' : ''}
              aria-pressed={Number(displayHour(draft.hour)) === hour}
              onClick={() => setDraft(current => ({ ...current, hour: hour % 12 + (current.hour >= 12 ? 12 : 0) }))}>{String(hour).padStart(2, '0')}</button>)}</div>
        </div>
        <div className="reservation-time-column" aria-label="Minutos">
          <span>MIN</span>
          <div className="reservation-time-list" ref={minuteListRef}>{Array.from({ length: 60 }, (_, minute) =>
            <button key={minute} type="button" className={draft.minute === minute ? 'is-selected' : ''}
              aria-pressed={draft.minute === minute}
              onClick={() => setDraft(current => ({ ...current, minute }))}>{String(minute).padStart(2, '0')}</button>)}</div>
        </div>
        <div className="reservation-time-column" aria-label="Periodo">
          <span>PERIODO</span>
          <div className="reservation-time-list">{['a.m.', 'p.m.'].map(option =>
            <button key={option} type="button" className={period === option ? 'is-selected' : ''}
              aria-pressed={period === option}
              onClick={() => setDraft(current => ({ ...current, hour: current.hour % 12 + (option === 'p.m.' ? 12 : 0) }))}>{option}</button>)}</div>
        </div>
      </div>
      <button className="reservation-time-confirm" type="button" onClick={commit}>CONFIRMAR HORA</button>
    </div>, document.body)}
  </div>
}

export function ReservationPeoplePicker({ value, max, onChange }: { value: number; max: number; onChange: (value: number) => void }) {
  return <div className="reservation-control">
    <span className="keltic-label">Personas (Máx {max})</span>
    <div className="reservation-people" role="group" aria-label="Cantidad de personas">
      <button type="button" aria-label="Quitar una persona" disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}><Minus size={17} /></button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label="Agregar una persona" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus size={17} /></button>
    </div>
  </div>
}
