import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Lenis from 'lenis';
import {
  AlertTriangle,
  Calendar,
  Clock,
  CreditCard,
  Hammer,
  LogOut,
  Shield,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  EstadoReservaNombre,
  ItemExtraDTO,
  PaqueteDTO,
  ReservaDetalleDTO,
  SalaDTO,
  UsuarioDTO,
  VoucherDTO,
} from '../../types/api.types';
import { ApiDomainError } from '../../api/engine';
import { tokenStorage } from '../../api/http';
import { useAuth } from '../../context/useAuth';
import { rutaInicioPorRol } from '../../router/rutas';
import { listarSalas } from '../../api/salas';
import { listarPaquetes } from '../../api/paquetes';
import { listarInventario } from '../../api/inventario';
import { listarReservas, crearReserva, cambiarEstadoReserva } from '../../api/reservas';
import { procesarPago } from '../../api/pagos';
import { buildCulqiCheckoutSettings, isCulqiPublicKeyConfigured, readCulqiResult } from '../../api/culqi';
import { calcularTotalMostrado } from './reservaTotal';
import { EXTRAS_CARRITO_INICIAL } from './extrasCarrito';
import { resolverDestinoReservar } from './reservaAuthGate';
import { Preloader } from '../../components/keltic/Preloader';
import {
  ShatterCanvas,
  triggerShatterBurst,
} from '../../components/keltic/ShatterCanvas';
import { CustomCursor } from '../../components/keltic/CustomCursor';
import { RageRoom3DStage } from '../../components/keltic/RageRoom3DStage';
import ClientProfileOverlay from '../perfil/ClientProfileOverlay';
import ShinyButton from '../../components/ui/shiny-button';
import { hasCompletePurchaseDraft, type PurchaseReturnState } from './purchaseDraft';
import { ReservationDatePicker, ReservationPeoplePicker, ReservationSelect, ReservationTimePicker } from './ReservationControls';

function smoothstep(min: number, max: number, value: number): number {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
}

const VISITANTE: UsuarioDTO = {
  id: '',
  nombre: 'Visitante',
  apellido: '',
  email: '',
  telefono: '',
  documentoIdentidad: '',
  rol: 'Cliente',
  activo: true,
  fechaRegistro: '',
};

const EXTRA_ITEM_ARTWORK: Record<string, string> = {
  'Guitarra Acústica Vieja': '/images/extra-items/guitarra-acustica.png',
  'Guitarra Eléctrica Descompuesta': '/images/extra-items/guitarra-electrica.png',
  'Horno Microondas': '/images/extra-items/microondas.png',
  'Impresora Láser de Oficina': '/images/extra-items/impresora-laser.png',
  'Laptop Obsoleta': '/images/extra-items/laptop.png',
  'Lote 5 Platos de Cerámica': '/images/extra-items/platos-ceramica.png',
};

export const SmashZone3D: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { usuario: sesionReal, isAuthenticated, logout } = useAuth();
  const returnState = location.state as PurchaseReturnState | null;
  const returningToPurchase = isAuthenticated && (returnState?.purchaseStep === 'reservar' || returnState?.purchaseStep === 'camaras');
  const returningToCheckout = returningToPurchase && returnState?.purchaseStep === 'reservar';
  const profileOpen = isAuthenticated && sesionReal?.rol === 'Cliente' && new URLSearchParams(location.search).get('perfil') === '1';
  const [booted, setBooted] = useState(returningToPurchase || profileOpen);
  const [stageReady, setStageReady] = useState(false);

  // Una recarga debe empezar en la portada; solo el retorno explícito desde
  // login conserva su desplazamiento hacia cámaras o pago.
  useLayoutEffect(() => {
    if (returningToPurchase || profileOpen) return;
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const resetScroll = () => window.scrollTo(0, 0);
    resetScroll();
    window.addEventListener('pageshow', resetScroll);
    return () => {
      window.removeEventListener('pageshow', resetScroll);
      window.history.scrollRestoration = previousRestoration;
    };
    // Este reinicio corresponde solo a la entrada inicial de la landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (booted) return;
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    return () => {
      document.documentElement.style.overflow = previousOverflow;
    };
  }, [booted]);

  useEffect(() => {
    if (!booted) return;
    // Dejar que la portada pinte antes de iniciar WebGL y decodificar el mazo.
    const timer = window.setTimeout(() => setStageReady(true), 250);
    return () => window.clearTimeout(timer);
  }, [booted]);

  // Progreso maestro del scroll (0.00 -> 1.00) controlado por Lenis
  const [scrollProgress, setScrollProgress] = useState(0);
  const lenisRef = useRef<Lenis | null>(null);
  const [smashSignal, setSmashSignal] = useState<number>(0);

  // La identidad y el token siempre provienen de la sesión compartida.
  const token = isAuthenticated ? tokenStorage.get() : null;
  const currentUser: UsuarioDTO = sesionReal
    ? { ...sesionReal, fechaRegistro: sesionReal.fechaRegistro ?? '' }
    : VISITANTE;

  // Catálogo
  const [salas, setSalas] = useState<SalaDTO[]>([]);
  const [paquetes, setPaquetes] = useState<PaqueteDTO[]>([]);
  const [inventario, setInventario] = useState<ItemExtraDTO[]>([]);

  // Configurador de Reserva y Pago
  const [selectedSalaId, setSelectedSalaId] = useState<number>(returnState?.purchaseDraft?.salaId ?? 0);
  const [selectedPaqueteId, setSelectedPaqueteId] = useState<number>(returnState?.purchaseDraft?.paqueteId ?? 0);
  const [numParticipantes, setNumParticipantes] = useState<number>(2);
  const [fechaInput, setFechaInput] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [horaInput, setHoraInput] = useState<string>('19:00');
  const [notasEspeciales, setNotasEspeciales] = useState<string>(
    'Playlist Heavy Metal / Industrial + Mazo de Demolición 5kg'
  );
  const [extrasCarrito, setExtrasCarrito] = useState<Record<number, number>>(
    returnState?.purchaseDraft?.extras ?? EXTRAS_CARRITO_INICIAL
  );

  // Sub-pestañas en el Capítulo 4 (100% enfocadas en el cliente)
  const [finalStageTab, setFinalStageTab] = useState<
    'arsenal' | 'reservar' | 'mis-reservas'
  >('arsenal');
  const [finalStageTabChosen, setFinalStageTabChosen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      setFinalStageTab('arsenal');
      setFinalStageTabChosen(false);
    }
  }, [isAuthenticated]);

  // Reservas y Pagos
  const [reservas, setReservas] = useState<ReservaDetalleDTO[]>([]);
  const [estadoReservaFiltro] = useState<EstadoReservaNombre | ''>('');
  const [reservaPendientePago, setReservaPendientePago] =
    useState<ReservaDetalleDTO | null>(null);
  const [voucherEmitido, setVoucherEmitido] = useState<VoucherDTO | null>(null);

  // Modales
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [adminTab, setAdminTab] = useState<'negocio' | 'sesiones'>('negocio');
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // ==========================================================================
  // LENIS SMOOTH SCROLL — IMPULSA EL MAZO Y LAS TRANSICIONES DE CAPÍTULOS
  // ==========================================================================
  useEffect(() => {
    if (!booted) return;

    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
      allowNestedScroll: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const prog = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      setScrollProgress(prog);
    });

    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [booted]);

  useEffect(() => {
    if (!booted) return;
    if (profileOpen) lenisRef.current?.stop();
    else lenisRef.current?.start();
  }, [booted, profileOpen]);

  const scrollToProgress = (targetPct: number) => {
    const maxScroll = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    lenisRef.current?.scrollTo(targetPct * maxScroll, { duration: 1.25 });
  };

  useEffect(() => {
    if (!booted || !returningToPurchase) return;
    if (returningToCheckout) {
      setFinalStageTab('reservar');
      setFinalStageTabChosen(true);
    }
    const frame = requestAnimationFrame(() => {
      scrollToProgress(returningToCheckout ? 0.92 : 0.38);
      navigate('/', { replace: true, state: null });
    });
    return () => cancelAnimationFrame(frame);
    // El estado de navegación se consume tras desplazar la landing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted, returningToPurchase, returningToCheckout, navigate]);

  const cargarTodo = async (
    actor = currentUser,
    filtroEst = estadoReservaFiltro
  ) => {
    // Catálogo público: carga sin sesión.
    try {
      const [salasData, paqData, invData] = await Promise.all([
        listarSalas(),
        listarPaquetes(),
        listarInventario(),
      ]);
      setSalas(salasData);
      setPaquetes(paqData);
      setInventario(invData);
      setSelectedSalaId((id) => salasData.some((sala) => sala.id === id && sala.activa) ? id : 0);
      setSelectedPaqueteId((id) => paqData.some((paquete) => paquete.id === id && paquete.activo) ? id : 0);
    } catch (err) {
      setSalas([]);
      setPaquetes([]);
      setInventario([]);
      setBannerMessage({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo cargar el catálogo.' });
    }

    if (!isAuthenticated || !token) {
      setReservas([]);
      return;
    }
    try {
      setReservas(await listarReservas(actor, filtroEst, token));
    } catch (err) {
      setBannerMessage({ type: 'error', text: err instanceof Error ? err.message : 'No se pudieron cargar tus reservas.' });
    }
  };

  useEffect(() => {
    cargarTodo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesionReal, estadoReservaFiltro]);

  // ==========================================================================
  // CURVA TRAPEZOIDAL DE TRANSICIÓN LIMPIA (ENTRADA -> MESETA ESTABLE -> SALIDA)
  // Evita que dos capítulos se encimen y ubica cada bloque en el lado opuesto al Mazo
  // ==========================================================================
  const computeCleanStageStyle = (
    enterStart: number,
    enterEnd: number,
    exitStart: number,
    exitEnd: number,
    side: 'left' | 'right'
  ): React.CSSProperties => {
    const p = scrollProgress;

    if (p < enterStart || p > exitEnd) {
      return {
        opacity: 0,
        pointerEvents: 'none',
        visibility: 'hidden',
        display: 'none',
      };
    }

    let opacity = 1;
    let offsetX = 0;
    let offsetY = 0;
    let scale = 1;
    let rotY = 0;

    const sign = side === 'left' ? -1 : 1;

    if (p < enterEnd) {
      // Fase de Entrada: viene desde el costado y abajo mientras el Mazo se acomoda en el lado opuesto
      const t = smoothstep(enterStart, enterEnd, p); // 0 -> 1
      const inv = 1 - t;
      opacity = t;
      offsetX = sign * 95 * inv;
      offsetY = 55 * inv;
      scale = 0.94 + 0.06 * t;
      rotY = -sign * 14 * inv;
    } else if (p > exitStart) {
      // Fase de Salida: se retira limpiamente antes de que el Mazo cruce hacia el otro lado
      const t = smoothstep(exitStart, exitEnd, p); // 0 -> 1
      opacity = 1 - t;
      offsetX = sign * 80 * t;
      offsetY = -55 * t;
      scale = 1 - 0.06 * t;
      rotY = sign * 12 * t;
    }

    return {
      opacity,
      pointerEvents: 'none', // La capa de pantalla completa no bloquea clics
      visibility: opacity <= 0.02 ? 'hidden' : 'visible',
      display: opacity <= 0.01 ? 'none' : 'flex',
      justifyContent: side === 'left' ? 'flex-start' : 'flex-end',
      transform: `translate3d(${offsetX.toFixed(1)}px, ${offsetY.toFixed(1)}px, 0px) scale(${scale.toFixed(3)}) rotateY(${rotY.toFixed(1)}deg)`,
    };
  };

  // Cálculos de reserva
  const salaSeleccionada = useMemo(
    () => salas.find((s) => s.id === selectedSalaId),
    [salas, selectedSalaId]
  );

  const paqueteSeleccionado = useMemo(
    () => paquetes.find((p) => p.id === selectedPaqueteId),
    [paquetes, selectedPaqueteId]
  );

  const cupoMaximoPermitido = useMemo(() => {
    if (!salaSeleccionada || !paqueteSeleccionado) return 4;
    return Math.min(
      salaSeleccionada.capacidadMaxima,
      paqueteSeleccionado.maxParticipantes
    );
  }, [salaSeleccionada, paqueteSeleccionado]);

  useEffect(() => {
    setNumParticipantes(current => Math.min(current, cupoMaximoPermitido));
  }, [cupoMaximoPermitido]);

  const fechaHoraInicioIso = useMemo(() => {
    try {
      return new Date(`${fechaInput}T${horaInput}:00Z`).toISOString();
    } catch {
      return new Date().toISOString();
    }
  }, [fechaInput, horaInput]);

  const fechaHoraFinCalculada = useMemo(() => {
    const dur = paqueteSeleccionado?.duracionMinutos || 45;
    const ini = new Date(fechaHoraInicioIso).getTime();
    return new Date(ini + dur * 60000).toISOString();
  }, [fechaHoraInicioIso, paqueteSeleccionado]);

  const desgloseCarrito = useMemo(() => {
    const items: { item: ItemExtraDTO; cantidad: number; subtotal: number }[] =
      [];
    let montoExtras = 0;

    for (const [idStr, cant] of Object.entries(extrasCarrito)) {
      if (cant <= 0) continue;
      const item = inventario.find((i) => i.id === Number(idStr));
      if (item && item.activo) {
        const sub = Number((item.precioUnitario * cant).toFixed(2));
        montoExtras += sub;
        items.push({ item, cantidad: cant, subtotal: sub });
      }
    }

    const montoPaquete = paqueteSeleccionado?.precio || 0;
    const montoTotal = Number((montoPaquete + montoExtras).toFixed(2));
    return { items, montoPaquete, montoExtras, montoTotal };
  }, [extrasCarrito, inventario, paqueteSeleccionado]);

  const totalMostrado = calcularTotalMostrado(
    desgloseCarrito.montoTotal,
    reservaPendientePago?.montoTotal
  );

  const solapamientoDetectado = useMemo(() => {
    if (!salaSeleccionada) return null;
    const iniMs = new Date(fechaHoraInicioIso).getTime();
    const finMs = new Date(fechaHoraFinCalculada).getTime();
    return reservas.find((r) => {
      if (r.idSala !== salaSeleccionada.id || r.estado === 'Cancelada')
        return false;
      const rIni = new Date(r.fechaHoraInicio).getTime();
      const rFin = new Date(r.fechaHoraFin).getTime();
      return iniMs < rFin && finMs > rIni;
    });
  }, [salaSeleccionada, fechaHoraInicioIso, fechaHoraFinCalculada, reservas]);

  const modificarExtraCantidad = (idItem: number, delta: number) => {
    const item = inventario.find((i) => i.id === idItem);
    if (!item) return;
    setExtrasCarrito((prev) => {
      const actual = prev[idItem] || 0;
      const nuevo = Math.max(0, Math.min(item.stockDisponible, actual + delta));
      return { ...prev, [idItem]: nuevo };
    });
  };

  const irALoginConSeleccion = () => {
    const purchaseDraft = { salaId: selectedSalaId, paqueteId: selectedPaqueteId, extras: extrasCarrito };
    navigate('/login', { state: {
        from: '/',
        purchaseStep: hasCompletePurchaseDraft(purchaseDraft) ? 'reservar' : 'camaras',
        purchaseDraft,
    } });
  };

  const irAReservarOLogin = () => {
    if (resolverDestinoReservar(isAuthenticated) === 'login') {
      irALoginConSeleccion();
      return;
    }
    setFinalStageTab('reservar');
    setFinalStageTabChosen(true);
  };

  const handleCrearReserva = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerMessage(null);
    if (!salaSeleccionada) {
      setBannerMessage({ type: 'error', text: 'Elige una cámara antes de confirmar tu reserva.' });
      return;
    }
    if (!paqueteSeleccionado) {
      setBannerMessage({ type: 'error', text: 'Elige un paquete antes de confirmar tu reserva.' });
      return;
    }
    if (resolverDestinoReservar(isAuthenticated) === 'login') {
      irALoginConSeleccion();
      return;
    }
    try {
      const extrasPayload = desgloseCarrito.items.map((x) => ({
        idItemExtra: x.item.id,
        cantidad: x.cantidad,
      }));

      const creada = await crearReserva(
        {
          idSala: selectedSalaId,
          idPaquete: selectedPaqueteId,
          fechaHoraInicio: fechaHoraInicioIso,
          numParticipantes,
          notasEspeciales,
          extras: extrasPayload,
        },
        currentUser,
        token
      );

      setReservaPendientePago(creada);
      setVoucherEmitido(null);
      setExtrasCarrito({});
      await cargarTodo();
      setSmashSignal((s) => s + 1);
      setBannerMessage({
        type: 'success',
        text: `¡Reserva #${creada.id.slice(0, 8)} registrada! Completa el pago a la derecha para confirmar tu sesión.`,
      });
    } catch (err) {
      setBannerMessage({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo crear la reserva.' });
    }
  };

  const handlePagarConCulqi = (reservaId: string, montoTotal: number) => {
    setBannerMessage(null);

    const culqi = window.Culqi;
    if (!culqi) {
      setBannerMessage({
        type: 'error',
        text: 'No se pudo cargar la pasarela de pagos. Revisa tu conexión e intenta de nuevo.',
      });
      return;
    }

    const publicKey = import.meta.env.VITE_CULQI_PUBLIC_KEY;
    if (!isCulqiPublicKeyConfigured(publicKey)) {
      setBannerMessage({
        type: 'error',
        text: 'Falta configurar VITE_CULQI_PUBLIC_KEY en el .env del Frontend con tu llave pública de Culqi.',
      });
      return;
    }

    culqi.publicKey = publicKey;
    culqi.settings(buildCulqiCheckoutSettings(montoTotal, reservaId));

    window.culqi = async () => {
      const resultado = readCulqiResult(window.Culqi ?? {});
      if (resultado.type === 'cancelled') return;

      if (resultado.type === 'error') {
        setBannerMessage({ type: 'error', text: resultado.message });
        return;
      }

      try {
        const voucher = await procesarPago(
          { idReserva: reservaId, idMetodoPago: 1, culqiToken: resultado.tokenId },
          currentUser,
          token
        );

        setVoucherEmitido(voucher);
        setReservaPendientePago(null);
        await cargarTodo();
        setSmashSignal((s) => s + 1);
        setBannerMessage({
          type: 'success',
          text: `¡Pago aprobado (${voucher.transaccionRef})! Sesión Confirmada.`,
        });
      } catch (err) {
        setBannerMessage({ type: 'error', text: err instanceof Error ? err.message : 'No se pudo procesar el pago.' });
      }
    };

    culqi.open();
  };

  return (
    <>
      {!booted && <Preloader onComplete={() => setBooted(true)} />}

      {/* 1. CHISPAZOS, CORTES Y GRIETAS DE CRISTAL POR ENCIMA DE TODA LA WEB */}
      <ShatterCanvas />
      {booted && !profileOpen && <CustomCursor />}

      {/* 2. ESCENARIO 3D FULL-VIEWPORT: SOLO EL MAZO, MOVIDO EXCLUSIVAMENTE POR EL SCROLL */}
      {stageReady && <RageRoom3DStage
        scrollProgress={scrollProgress}
        smashSignal={smashSignal}
      />}

      {/* 3. BARRA SUPERIOR FIJA */}
      <header className="keltic-navbar">
        <button className="navbar-brand" type="button" aria-label="Ir al inicio de SmashZone" onClick={() => scrollToProgress(0)}>
          <img src="/images/icon/image.png" alt="SmashZone" />
        </button>

        <nav className="navbar-links" aria-label="Secciones de SmashZone">
          <button
            className={`nav-link-btn ${scrollProgress < 0.22 ? 'active' : ''}`}
            data-section="inicio"
            onClick={() => scrollToProgress(0.0)}
          >
            01 // Inicio
          </button>
          <button
            className={`nav-link-btn ${
              scrollProgress >= 0.22 && scrollProgress < 0.49 ? 'active' : ''
            }`}
            data-section="camaras"
            onClick={() => scrollToProgress(0.35)}
          >
            02 // Cámaras
          </button>
          <button
            className={`nav-link-btn ${
              scrollProgress >= 0.49 && scrollProgress < 0.75 ? 'active' : ''
            }`}
            data-section="paquetes"
            onClick={() => scrollToProgress(0.62)}
          >
            03 // Paquetes
          </button>
          <button
            className={`nav-link-btn ${
              scrollProgress >= 0.75 && finalStageTab === 'arsenal'
                ? 'active'
                : ''
            }`}
            data-section="arsenal"
            onClick={() => {
              setFinalStageTab('arsenal');
              setFinalStageTabChosen(true);
              scrollToProgress(0.92);
            }}
          >
            04 // Arsenal Extra
          </button>
          {isAuthenticated && (
          <button
            className={`nav-link-btn nav-link-btn--unlocked ${
              scrollProgress >= 0.75 && finalStageTab === 'reservar'
                ? 'active'
                : ''
            }`}
            data-section="reservar"
            onClick={() => {
              setFinalStageTab('reservar');
              setFinalStageTabChosen(true);
              scrollToProgress(0.92);
            }}
          >
            05 // Reservar ({desgloseCarrito.items.reduce((a, b) => a + b.cantidad, 0)})
          </button>
          )}
          {isAuthenticated && (
          <button
            className={`nav-link-btn nav-link-btn--unlocked ${
              scrollProgress >= 0.75 && finalStageTab === 'mis-reservas'
                ? 'active'
                : ''
            }`}
            data-section="mis-reservas"
            onClick={() => {
              setFinalStageTab('mis-reservas');
              setFinalStageTabChosen(true);
              scrollToProgress(0.92);
            }}
          >
            06 // Mis Reservas
          </button>
          )}
        </nav>

        <div className="navbar-actions">
          {(currentUser.rol === 'Admin' || currentUser.rol === 'Staff') && (
            <button
              type="button"
              className="btn-keltic-primary navbar-panel-button"
              style={{
                padding: '0.45rem 0.85rem',
                fontSize: '0.68rem',
              }}
              onClick={() => navigate(rutaInicioPorRol(currentUser.rol))}
            >
              <Shield size={13} />
              {currentUser.rol === 'Admin' ? 'PANEL ADMIN →' : 'CONSOLA STAFF COMPLETA →'}
            </button>
          )}

          {isAuthenticated && currentUser.rol === 'Cliente' && (
            <button
              type="button"
              className="btn-keltic-outline"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.68rem' }}
              onClick={() => navigate('/?perfil=1')}
            >
              <UserCheck size={13} />
              MI PERFIL
            </button>
          )}

          {(!isAuthenticated || currentUser.rol === 'Staff') && <button
            type="button"
            className="btn-keltic-outline navbar-account"
            style={{ padding: '0.45rem 0.85rem', fontSize: '0.68rem' }}
            onClick={() => isAuthenticated ? setAuthModalOpen(true) : irALoginConSeleccion()}
          >
            <UserCheck size={13} />
            <span className="navbar-account-label">{isAuthenticated ? `${currentUser.nombre} (${currentUser.rol})` : 'INICIAR SESIÓN'}</span>
          </button>}
        </div>
      </header>

      {/* Notificaciones flotantes */}
      {bannerMessage && (
        <div
          style={{
            position: 'fixed',
            top: 72,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 4000,
            width: '92%',
            maxWidth: 860,
          }}
        >
          <div
            className={`alert-banner ${bannerMessage.type === 'success' ? 'success' : ''}`}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <span>{bannerMessage.text}</span>
            <button
              onClick={() => setBannerMessage(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
              }}
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================================================
          VIEWPORT FIJO 3D CON TRANSICIONES REUBICADAS LADO A LADO CON EL MAZO
          ==================================================================== */}
      <div className="scrolly-fixed-viewport">
        {/* ------------------------------------------------------------------
            CAPÍTULO 01 (0.00 -> 0.28): PORTADA A LA IZQUIERDA | MAZO A LA DERECHA
            ------------------------------------------------------------------ */}
        <div
          className="scrolly-stage-layer"
          style={computeCleanStageStyle(-0.1, 0.0, 0.18, 0.28, 'left')}
        >
          <div
            className="scrolly-interactive-panel hero-panel"
            style={{ maxWidth: 900 }}
          >
            <h1 className="hero-headline">
              ENTRA. EQUÍPATE.
              <br />
              <span className="outline-stroke">DESTRÚYELO TODO.</span>
            </h1>
            <p className="hero-lead">
              Descarga toda la presión en nuestras bóvedas acorazadas. Baja con
              el scroll para ver cómo el mazo recorre las cámaras, los paquetes
              de demolición y el arsenal disponible.
            </p>

            <div
              style={{
                display: 'flex',
                gap: '1rem',
                flexWrap: 'wrap',
                marginBottom: '2.2rem',
              }}
            >
              <button
                type="button"
                className="btn-keltic-primary"
                data-cursor="¡GOLPEAR!"
                onClick={() => setSmashSignal((s) => s + 1)}
              >
                <Hammer size={17} /> ¡PROBAR GOLPE DE MAZO!
              </button>
              <button
                type="button"
                className="btn-keltic-outline"
                onClick={() => scrollToProgress(0.35)}
              >
                EXPLORAR CÁMARAS ↓
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: '1.2rem',
                borderTop: '1px solid var(--border-hairline)',
                paddingTop: '1.2rem',
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                    color: 'var(--accent-fire)',
                  }}
                >
                  {salas.filter((s) => s.activa).length} BÓVEDAS
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  HORMIGÓN INSONORIZADO
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                  }}
                >
                  {inventario.reduce((a, b) => a + b.stockDisponible, 0)}{' '}
                  OBJETOS
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  LISTOS PARA ROMPER HOY
                </div>
              </div>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.6rem',
                    fontWeight: 800,
                  }}
                >
                  100% SEGURO
                </div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--text-secondary)',
                  }}
                >
                  CASCO, VISOR Y GUANTES KEVLAR
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            CAPÍTULO 02 (0.24 -> 0.58): CÁMARAS A LA DERECHA | MAZO A LA IZQUIERDA
            ------------------------------------------------------------------ */}
        <div
          className="scrolly-stage-layer chapter-cameras"
          style={computeCleanStageStyle(0.24, 0.33, 0.48, 0.58, 'right')}
        >
          <div
            className="scrolly-interactive-panel"
            style={{ maxWidth: 820 }}
          >
            <div style={{ marginBottom: '1.2rem' }}>
              <div className="section-index-tag">
                [ CAPÍTULO 02 // ESCENARIOS BLINDADOS ]
              </div>
              <h2 className="section-title">ELIGE TU CÁMARA DE DESTRUCCIÓN</h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1rem',
              }}
            >
              {salas.map((sala, idx) => {
                const isSel = sala.id === selectedSalaId;
                return (
                  <div
                    key={sala.id}
                    className={`keltic-card ${isSel ? 'is-selected' : ''}`}
                    style={{ opacity: sala.activa ? 1 : 0.55 }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          marginBottom: '0.6rem',
                        }}
                      >
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.68rem',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          BÓVEDA // 0{idx + 1}
                        </span>
                        <span
                          className={`keltic-badge ${
                            sala.activa ? 'badge-chapter' : 'badge-muted'
                          }`}
                        >
                          {sala.activa ? 'DISPONIBLE' : 'MANTENIMIENTO'}
                        </span>
                      </div>
                      <h3
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.2rem',
                          marginBottom: '0.4rem',
                        }}
                      >
                        {sala.nombre}
                      </h3>
                      <p
                        style={{
                          fontSize: '0.8rem',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.45,
                          marginBottom: '0.9rem',
                        }}
                      >
                        {sala.descripcion}
                      </p>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderTop: '1px solid var(--border-hairline)',
                        paddingTop: '0.75rem',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.72rem',
                        }}
                      >
                        <Users
                          size={13}
                          style={{
                            verticalAlign: 'middle',
                            marginRight: '0.3rem',
                            color: 'var(--chapter-accent)',
                          }}
                        />
                        MÁX {sala.capacidadMaxima} PAX
                      </span>
                      <button
                        type="button"
                        disabled={!sala.activa}
                        className={
                          isSel ? 'btn-keltic-primary chapter-select-button' : 'btn-keltic-outline'
                        }
                        style={{ padding: '0.42rem 0.85rem', fontSize: '0.68rem' }}
                        onClick={() => {
                          setSelectedSalaId(sala.id);
                          setSmashSignal((s) => s + 1);
                        }}
                      >
                        {isSel ? 'SELECCIONADA ✓' : 'ELEGIR'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            CAPÍTULO 03 (0.54 -> 0.85): PAQUETES A LA IZQUIERDA | MAZO A LA DERECHA
            ------------------------------------------------------------------ */}
        <div
          className="scrolly-stage-layer chapter-packages"
          style={computeCleanStageStyle(0.54, 0.63, 0.76, 0.85, 'left')}
        >
          <div
            className="scrolly-interactive-panel"
            style={{ maxWidth: 820 }}
          >
            <div style={{ marginBottom: '1.2rem' }}>
              <div className="section-index-tag">
                [ CAPÍTULO 03 // PLANES Y TIEMPO EN CÁMARA ]
              </div>
              <h2 className="section-title">ELIGE TU PAQUETE DE FURIA</h2>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '1rem',
              }}
            >
              {paquetes
                .filter((p) => p.activo)
                .map((paq) => {
                  const isSel = paq.id === selectedPaqueteId;
                  return (
                    <div
                      key={paq.id}
                      className={`keltic-card ${isSel ? 'is-selected' : ''}`}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginBottom: '0.6rem',
                          }}
                        >
                          <span className="keltic-badge badge-chapter">
                            <Clock size={11} /> {paq.duracionMinutos} MIN
                          </span>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.68rem',
                              color: 'var(--chapter-accent)',
                            }}
                          >
                            {paq.cantidadItemsEstandar} OBJETOS BASE
                          </span>
                        </div>
                        <h3
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '1.2rem',
                            marginBottom: '0.4rem',
                          }}
                        >
                          {paq.nombre}
                        </h3>
                        <p
                          style={{
                            fontSize: '0.8rem',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.45,
                            marginBottom: '0.9rem',
                          }}
                        >
                          {paq.descripcion}
                        </p>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderTop: '1px solid var(--border-hairline)',
                          paddingTop: '0.75rem',
                        }}
                      >
                        <div
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '1.55rem',
                            fontWeight: 800,
                            color: 'var(--chapter-accent)',
                          }}
                        >
                          S/ {paq.precio.toFixed(2)}
                        </div>
                        <button
                          type="button"
                          className={
                            isSel ? 'btn-keltic-primary chapter-select-button' : 'btn-keltic-outline'
                          }
                          style={{
                            padding: '0.42rem 0.85rem',
                            fontSize: '0.68rem',
                          }}
                          onClick={() => {
                            setSelectedPaqueteId(paq.id);
                            setSmashSignal((s) => s + 1);
                          }}
                        >
                          {isSel ? 'PAQUETE ACTIVO ✓' : 'SELECCIONAR'}
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>

        {/* ------------------------------------------------------------------
            CAPÍTULO 04 (0.81 -> 1.00): ARSENAL, RESERVA & OPERACIONES A LA DERECHA | MAZO A LA IZQUIERDA
            ------------------------------------------------------------------ */}
        <div
          className={`scrolly-stage-layer chapter-${finalStageTab}`}
          style={computeCleanStageStyle(0.81, 0.89, 1.05, 1.15, 'right')}
        >
          <div
            className="scrolly-interactive-panel"
            style={{ maxWidth: 880 }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.8rem',
                marginBottom: '1rem',
              }}
            >
              <div>
                <div className="section-index-tag">
                  [ CAPÍTULO 04 // PERSONALIZACIÓN Y AGENDAMIENTO ]
                </div>
                <h2 className="section-title">
                  {finalStageTab === 'arsenal'
                    ? 'ARSENAL DE OBJETOS EXTRA'
                    : finalStageTab === 'reservar'
                      ? 'CONFIRMA TU RESERVA Y PAGO'
                      : 'MIS RESERVAS'}
                </h2>
              </div>

              {isAuthenticated && (
              <div className="role-switcher-pill">
                <button
                  type="button"
                  className={`role-btn ${finalStageTabChosen && finalStageTab === 'arsenal' ? 'is-selected' : ''}`}
                  onClick={() => { setFinalStageTab('arsenal'); setFinalStageTabChosen(true); }}
                >
                  1. Arsenal Extra
                </button>
                <button
                  type="button"
                  className={`role-btn ${finalStageTabChosen && finalStageTab === 'reservar' ? 'is-selected' : ''}`}
                  onClick={irAReservarOLogin}
                >
                  2. Reservar y Pagar
                </button>
                <button
                  type="button"
                  className={`role-btn ${finalStageTabChosen && finalStageTab === 'mis-reservas' ? 'is-selected' : ''}`}
                  onClick={() => { setFinalStageTab('mis-reservas'); setFinalStageTabChosen(true); }}
                >
                  3. Mis Reservas ({reservas.filter((r) => r.idCliente === currentUser.id).length})
                </button>
              </div>
              )}
            </div>

            {/* SUB-VISTA 1: ARSENAL DE OBJETOS EXTRA */}
            {finalStageTab === 'arsenal' && (
              <div>
                <div className="extra-items-grid">
                  {inventario
                    .filter((i) => i.activo)
                    .slice(0, 6)
                    .map((item) => {
                      const cant = extrasCarrito[item.id] || 0;
                      return (
                        <div
                          key={item.id}
                          className={`keltic-card extra-item-card ${cant > 0 ? 'is-selected' : ''}`}
                        >
                          {EXTRA_ITEM_ARTWORK[item.nombre] && (
                            <img
                              className={`extra-item-artwork ${
                                item.nombre === 'Impresora Láser de Oficina' ||
                                item.nombre === 'Lote 5 Platos de Cerámica'
                                  ? 'is-mirrored'
                                  : ''
                              }`}
                              src={EXTRA_ITEM_ARTWORK[item.nombre]}
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                            />
                          )}
                          <div className="extra-item-content">
                            <div className="extra-item-meta">
                              <span className="keltic-badge badge-chapter">
                                {item.categoria}
                              </span>
                              <span className="keltic-badge badge-muted">
                                {item.stockDisponible} DISP.
                              </span>
                            </div>
                            <h4 className="extra-item-title">{item.nombre}</h4>
                            <div className="extra-item-footer">
                              <span className="extra-item-price">
                                + S/ {item.precioUnitario.toFixed(2)}
                              </span>
                              <div className="extra-item-quantity">
                                <button
                                  type="button"
                                  className="btn-keltic-outline"
                                  style={{ padding: '0.25rem 0.6rem' }}
                                  onClick={() => modificarExtraCantidad(item.id, -1)}
                                  aria-label={`Quitar ${item.nombre}`}
                                >
                                  -
                                </button>
                                <span className="extra-item-count">{cant}</span>
                                <button
                                  type="button"
                                  className="btn-keltic-primary"
                                  style={{ padding: '0.25rem 0.6rem' }}
                                  onClick={() => {
                                    modificarExtraCantidad(item.id, 1);
                                    setSmashSignal((s) => s + 1);
                                  }}
                                  aria-label={`Agregar ${item.nombre}`}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <ShinyButton
                    label={isAuthenticated ? `CONTINUAR A FECHA Y PAGO (TOTAL: S/ ${desgloseCarrito.montoTotal.toFixed(2)}) →` : 'INICIA SESIÓN PARA CONTINUAR →'}
                    accentColor="#ff7024"
                    accentSoftColor="#ffad75"
                    onClick={irAReservarOLogin}
                  />
                </div>
              </div>
            )}

            {/* SUB-VISTA 2: FORMULARIO DE RESERVA + PASARELA CULQI */}
            {isAuthenticated && finalStageTab === 'reservar' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.25fr 0.95fr',
                  gap: '1.1rem',
                }}
              >
                <form onSubmit={handleCrearReserva} className="keltic-card reservation-form-card">
                  <div className="reservation-form-grid">
                    <ReservationSelect label="Cámara" placeholder="Elige una cámara"
                      value={selectedSalaId} onChange={setSelectedSalaId}
                      options={salas.map(sala => ({ value: sala.id, label: sala.nombre,
                        detail: `MÁX ${sala.capacidadMaxima} PERSONAS${sala.activa ? '' : ' · NO DISPONIBLE'}`,
                        disabled: !sala.activa }))} />
                    <ReservationSelect label="Paquete" placeholder="Elige un paquete"
                      value={selectedPaqueteId} onChange={setSelectedPaqueteId}
                      options={paquetes.filter(paquete => paquete.activo).map(paquete => ({
                        value: paquete.id, label: paquete.nombre,
                        detail: `S/ ${paquete.precio.toFixed(2)} · ${paquete.duracionMinutos} MIN`,
                      }))} />
                  </div>

                  <div className="reservation-form-grid three">
                    <ReservationDatePicker value={fechaInput} onChange={setFechaInput} />
                    <ReservationTimePicker value={horaInput} onChange={setHoraInput} />
                    <ReservationPeoplePicker value={numParticipantes}
                      max={cupoMaximoPermitido} onChange={setNumParticipantes} />
                  </div>

                  {solapamientoDetectado && (
                    <div
                      className="alert-banner"
                      style={{ marginBottom: '0.8rem' }}
                    >
                      <AlertTriangle
                        size={14}
                        style={{
                          verticalAlign: 'middle',
                          marginRight: '0.35rem',
                        }}
                      />
                      Horario ocupado en esta cámara entre{' '}
                      {new Date(
                        solapamientoDetectado.fechaHoraInicio
                      ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      y{' '}
                      {new Date(
                        solapamientoDetectado.fechaHoraFin
                      ).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      .
                    </div>
                  )}

                  <div style={{ marginBottom: '1rem' }}>
                    <label className="keltic-label">
                      Playlist / Notas Especiales
                    </label>
                    <input
                      type="text"
                      className="keltic-input"
                      value={notasEspeciales}
                      onChange={(e) => setNotasEspeciales(e.target.value)}
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-keltic-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                  >
                    <Calendar size={16} /> CONFIRMAR RESERVA (S/{' '}
                    {desgloseCarrito.montoTotal.toFixed(2)})
                  </button>
                </form>

                <div className="keltic-card is-selected">
                  <div>
                    <div className="ticket-row">
                      <span>Cámara:</span>
                      <strong>{salaSeleccionada?.nombre}</strong>
                    </div>
                    <div className="ticket-row">
                      <span>Paquete:</span>
                      <strong>
                        {paqueteSeleccionado?.nombre} (S/{' '}
                        {desgloseCarrito.montoPaquete.toFixed(2)})
                      </strong>
                    </div>
                    {desgloseCarrito.items.map((x) => (
                      <div key={x.item.id} className="ticket-row">
                        <span>
                          {x.cantidad}x {x.item.nombre}
                        </span>
                        <span>S/ {x.subtotal.toFixed(2)}</span>
                      </div>
                    ))}
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        paddingTop: '0.75rem',
                        marginTop: '0.5rem',
                        borderTop: '2px solid var(--accent-fire)',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.75rem',
                        }}
                      >
                        TOTAL A PAGAR
                      </span>
                      <span
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '1.9rem',
                          fontWeight: 800,
                          color: 'var(--accent-fire)',
                        }}
                      >
                        S/ {totalMostrado.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {reservaPendientePago && (
                    <div
                      style={{
                        marginTop: '0.85rem',
                        paddingTop: '0.85rem',
                        borderTop: '1px solid var(--border-strong)',
                      }}
                    >
                      <div style={{ marginBottom: '0.6rem' }}>
                        <label className="keltic-label">
                          Pago con Tarjeta (Reserva #
                          {reservaPendientePago.id.slice(0, 8)})
                        </label>
                        <p
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.75rem',
                            opacity: 0.7,
                            margin: 0,
                          }}
                        >
                          Se abrirá el checkout de Culqi (modo prueba). Usa
                          4111 1111 1111 1111 para aprobar o 4000 0000 0000
                          0002 para simular un rechazo.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn-keltic-primary"
                        style={{ width: '100%', justifyContent: 'center' }}
                        onClick={() =>
                          handlePagarConCulqi(
                            reservaPendientePago.id,
                            reservaPendientePago.montoTotal
                          )
                        }
                      >
                        <CreditCard size={15} /> PAGAR Y EMITIR VOUCHER
                      </button>
                    </div>
                  )}

                  {voucherEmitido && (
                    <div
                      style={{
                        marginTop: '0.85rem',
                        padding: '0.85rem',
                        background: 'rgba(0, 230, 118, 0.1)',
                        border: '1px solid var(--accent-confirmed)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.74rem',
                      }}
                    >
                      <div
                        style={{ color: 'var(--accent-confirmed)', fontWeight: 700 }}
                      >
                        ✓ VOUCHER EMITIDO: {voucherEmitido.transaccionRef}
                      </div>
                      <div>
                        {voucherEmitido.sala} • S/{' '}
                        {voucherEmitido.monto.toFixed(2)} •{' '}
                        {voucherEmitido.estadoReserva}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SUB-VISTA 3: MIS RESERVAS (EXCLUSIVO DEL CLIENTE) */}
            {isAuthenticated && finalStageTab === 'mis-reservas' && (
              <div className="keltic-table-wrap">
                <table className="keltic-table">
                  <thead>
                    <tr>
                      <th>Código Reserva</th>
                      <th>Cámara & Paquete</th>
                      <th>Horario Agendado</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservas
                      .filter((r) => r.idCliente === currentUser.id)
                      .map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>
                            <strong>#{r.id.slice(0, 8)}</strong>
                          </td>
                          <td>
                            <strong>{r.nombreSala}</strong> ({r.nombrePaquete})
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)' }}>
                            {new Date(r.fechaHoraInicio).toLocaleString()}
                          </td>
                          <td
                            style={{
                              fontFamily: 'var(--font-mono)',
                              color: 'var(--accent-fire)',
                              fontWeight: 700,
                            }}
                          >
                            S/ {r.montoTotal.toFixed(2)}
                          </td>
                          <td>
                            <span className={`keltic-badge ${r.estado === 'Confirmada' ? 'badge-confirmed' : r.estado === 'Cancelada' ? 'badge-cancelled' : 'badge-pending'}`}>
                              {r.estado}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                              {r.estado === 'Pendiente' && (
                                <button
                                  type="button"
                                  className="btn-keltic-primary"
                                  style={{
                                    padding: '0.3rem 0.65rem',
                                    fontSize: '0.66rem',
                                  }}
                                  onClick={() => {
                                    setReservaPendientePago(r);
                                    setFinalStageTab('reservar');
                                  }}
                                >
                                  Pagar
                                </button>
                              )}
                              {(r.estado === 'Pendiente' ||
                                r.estado === 'Confirmada') && (
                                <button
                                  type="button"
                                  className="btn-keltic-outline"
                                  style={{
                                    padding: '0.3rem 0.65rem',
                                    fontSize: '0.66rem',
                                  }}
                                  onClick={async () => {
                                    await cambiarEstadoReserva(
                                      r.id,
                                      'Cancelada',
                                      currentUser,
                                      token
                                    );
                                    await cargarTodo();
                                  }}
                                >
                                  Cancelar
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    {reservas.filter((r) => r.idCliente === currentUser.id).length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          style={{
                            textAlign: 'center',
                            padding: '2.5rem 1rem',
                            color: 'var(--text-secondary)',
                            fontSize: '0.85rem',
                          }}
                        >
                          No tienes reservas registradas actualmente. Personaliza tu sesión y horario en la pestaña <strong>2. Reservar y Pagar</strong>.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Progreso visual del recorrido */}
      <div
        className="scrolly-progress-bar"
        style={{ width: `${(scrollProgress * 100).toFixed(1)}%` }}
      />

      {/* PISTA DE SCROLL DE 680VH */}
      <div className="scrolly-spacer-track" />

      {/* MODAL DE CUENTA (CON ACCESO PRIVADO A OPERACIONES) */}
      {authModalOpen && (
        <div
          className="keltic-modal-backdrop"
          onClick={() => setAuthModalOpen(false)}
        >
          <div className="keltic-modal" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '1rem',
              }}
            >
              <strong>CUENTA SMASHZONE ({currentUser.rol})</strong>
              <button
                type="button"
                className="btn-keltic-outline"
                style={{ padding: '0.3rem 0.6rem' }}
                onClick={() => setAuthModalOpen(false)}
              >
                <X size={14} />
              </button>
            </div>
            <div className="ticket-row">
              <span>Usuario:</span>
              <strong>
                {currentUser.nombre} {currentUser.apellido}
              </strong>
            </div>
            <div className="ticket-row">
              <span>Email:</span>
              <strong>{currentUser.email}</strong>
            </div>
            <div className="ticket-row">
              <span>Rol de Acceso:</span>
              <strong style={{ color: currentUser.rol === 'Cliente' ? 'var(--text-primary)' : 'var(--accent-fire)' }}>
                {currentUser.rol}
              </strong>
            </div>

            {(currentUser.rol === 'Admin' || currentUser.rol === 'Staff') && (
              <div style={{ marginTop: '1.2rem', paddingTop: '0.8rem', borderTop: '1px solid var(--border-hairline)' }}>
                <button
                  type="button"
                  className="btn-keltic-primary"
                  style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.78rem' }}
                  onClick={() => {
                    setAuthModalOpen(false);
                    navigate(rutaInicioPorRol(currentUser.rol));
                  }}
                >
                  <Shield size={14} />
                  {currentUser.rol === 'Admin'
                    ? 'IR AL PANEL DE CONTROL ADMINISTRATIVO →'
                    : 'IR A LA CONSOLA DE OPERACIONES STAFF →'}
                </button>
              </div>
            )}

            {isAuthenticated && (
              <div style={{ marginTop: '1.2rem', paddingTop: '0.8rem', borderTop: '1px solid var(--border-hairline)' }}>
                <button
                  type="button"
                  className="btn-keltic-outline"
                  style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.78rem' }}
                  onClick={() => {
                    setAuthModalOpen(false);
                    logout();
                    navigate('/', { replace: true });
                  }}
                >
                  <LogOut size={14} />
                  CERRAR SESIÓN
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {profileOpen && <ClientProfileOverlay onClose={() => navigate('/', { replace: true })} />}

          </>
  );
};

export default SmashZone3D;
