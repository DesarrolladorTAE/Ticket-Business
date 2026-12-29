import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Box, Button, Chip, IconButton, Menu, MenuItem, Skeleton, Tooltip, Typography } from "@mui/material";
import { keyframes } from "@emotion/react";
import { alpha } from "@mui/material/styles";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import SortByAlphaRoundedIcon from "@mui/icons-material/SortByAlphaRounded";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";

import { useAuth } from "../../auth/context/AuthContext";
import { normalizarRol } from "../services/adapters";
import {
  actualizarPreferenciasTablero,
  cambiarEstadoTicket,
  listarAgentes,
  listarEstados,
  listarTickets,
  obtenerPerfil,
} from "../services/api";
import { mensajeError, useAsyncData } from "../hooks/useAsyncData";
import { useArrastreTicket } from "../board/useArrastreTicket";
import { PageHeader, Panel, SearchField, Aviso, tonoAvatar } from "../ui/kit";
import TicketCard from "../components/TicketCard";
import TicketFormDialog from "../components/TicketFormDialog";
import ResolverTicketDialog from "../components/ResolverTicketDialog";

const LIMITE_POR_COLUMNA = 60;

/**
 * Catálogos de las preferencias del tablero. Los valores deben coincidir con
 * `ProfileController::VIGENCIAS_TABLERO` / `ORDENES_TABLERO` en el backend.
 */
const VIGENCIAS = [
  { valor: "todas", etiqueta: "Todas las vigencias" },
  { valor: "vencidas", etiqueta: "Vencidas" },
  { valor: "hoy", etiqueta: "Vence hoy" },
  { valor: "por_vencer", etiqueta: "Por vencer (1-2 días)" },
  { valor: "vigentes", etiqueta: "Vigentes" },
  { valor: "sin_vigencia", etiqueta: "Sin vigencia" },
  { valor: "finalizadas", etiqueta: "Finalizadas" },
];

const ORDENES = [
  { valor: "manual", etiqueta: "Orden manual" },
  { valor: "alfabetico_asc", etiqueta: "Alfabético (A-Z)" },
  { valor: "alfabetico_desc", etiqueta: "Alfabético (Z-A)" },
];

/** Cada filtro de vigencia contra el `due_status` que ya calcula la API. */
const VIGENCIA_ESTADOS = {
  vencidas: ["overdue"],
  hoy: ["due_today"],
  por_vencer: ["warning"],
  vigentes: ["normal"],
  sin_vigencia: ["unknown"],
  finalizadas: ["finalized"],
};

/** Valores por omisión de una columna sin preferencia guardada. */
const PREFERENCIAS_COLUMNA = { orden: "manual", vigencia: "todas" };

/** Descarta valores desconocidos que lleguen del servidor o de una versión vieja. */
const depurarPreferencias = (columnas) => {
  const resultado = {};

  Object.entries(columnas ?? {}).forEach(([clave, valor]) => {
    if (!valor || typeof valor !== "object") return;

    resultado[String(clave)] = {
      orden: ORDENES.some((opcion) => opcion.valor === valor.orden)
        ? valor.orden
        : PREFERENCIAS_COLUMNA.orden,

      vigencia: VIGENCIAS.some((opcion) => opcion.valor === valor.vigencia)
        ? valor.vigencia
        : PREFERENCIAS_COLUMNA.vigencia,
    };
  });

  return resultado;
};

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Alfabético por título; el folio desempata para que el orden sea estable. */
const compararAlfabetico = (a, b) => {
  const titulo = normalizar(a.titulo).localeCompare(normalizar(b.titulo), "es");

  if (titulo !== 0) return titulo;

  return normalizar(a.folio).localeCompare(normalizar(b.folio), "es");
};

const cargarTablero = async () => {
  const [tickets, estados, agentes, perfil] = await Promise.all([
    listarTickets(),
    listarEstados().catch(() => []),
    listarAgentes()
      .then((resultado) => resultado.filas)
      .catch(() => []),
    obtenerPerfil().catch(() => null),
  ]);

  const columnas =
    estados.length > 0
      ? [...estados].sort((a, b) => a.id - b.id)
      : Array.from(new Map(tickets.map((ticket) => [ticket.estadoId, { id: ticket.estadoId, nombre: ticket.estado }])).values());

  return {
    tickets,
    columnas,
    agentes,
    preferencias: depurarPreferencias(perfil?.board_preferences?.columnas),
  };
};


const aparecer = keyframes`
  0% { transform: scale(0.94); opacity: 0.65; }
  62% { transform: scale(1.015); opacity: 1; }
  100% { transform: scale(1); }
`;

const elevar = keyframes`
  0% { transform: scale(0.985) translateY(2px); }
  100% { transform: scale(1.03) translateY(-1px); }
`;

function Columna({
  columna,
  tickets,
  total,
  onAbrir,
  onPointerDown,
  puedeMoverTicket,
  esDestino,
  altoFantasma,
  hayArrastre,
  indiceFantasma,
  ticketArrastradoId,
  destacado,
  huecoAlFinal,
  preferencia,
  onCambiarOrden,
  onCambiarVigencia,
}) {
  const [anclaVigencia, setAnclaVigencia] = useState(null);
  const visibles = tickets.slice(0, LIMITE_POR_COLUMNA);
  // La tarjeta que se arrastra sale de la lista: su hueco ocupa el lugar y el
  // índice visible coincide con el índice que se persiste.
  const visiblesRender =
    ticketArrastradoId != null
      ? visibles.filter((ticket) => ticket.id !== ticketArrastradoId)
      : visibles;
  const vencidos = tickets.filter((ticket) => ticket.venceEstado === "overdue").length;
  const mostrarFantasma = esDestino && hayArrastre;
  // Con orden alfabético la tarjeta siempre entra al final de la columna, así
  // que el hueco se dibuja ahí y no donde está el puntero.
  const indiceHueco = huecoAlFinal
    ? visiblesRender.length
    : Math.max(0, Math.min(indiceFantasma ?? 0, visiblesRender.length));

  const ordenActivo = preferencia?.orden ?? PREFERENCIAS_COLUMNA.orden;
  const vigenciaActiva = preferencia?.vigencia ?? PREFERENCIAS_COLUMNA.vigencia;
  const etiquetaOrden = ORDENES.find((opcion) => opcion.valor === ordenActivo)?.etiqueta ?? "Orden manual";
  const etiquetaVigencia =
    VIGENCIAS.find((opcion) => opcion.valor === vigenciaActiva)?.etiqueta ?? "Todas las vigencias";
  const siguienteOrden =
    ORDENES[(ORDENES.findIndex((opcion) => opcion.valor === ordenActivo) + 1) % ORDENES.length];
  const filtraVigencia = vigenciaActiva !== "todas";
  const ordenaAlfabetico = ordenActivo !== "manual";

  const hueco = (
    <Box
      aria-hidden="true"
      data-hueco="true"
      sx={(theme) => ({
        height: altoFantasma,
        flexShrink: 0,
        borderRadius: "10px",
        border: `1px dashed ${alpha(theme.palette.primary.main, 0.55)}`,
        backgroundColor: alpha(theme.palette.primary.main, 0.06),
        display: "grid",
        placeItems: "center",
      })}
    >
      <Typography variant="caption" sx={{ color: "primary.main" }}>
        Suelta aquí
      </Typography>
    </Box>
  );

  return (
    <Box
      data-columna-id={columna.id}
      sx={(theme) => ({
        flex: "0 0 310px",
        width: 310,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        maxHeight: "100%",
        borderRadius: "12px",
        border: `1px solid ${esDestino ? theme.palette.primary.main : theme.palette.divider}`,
        backgroundColor: esDestino ? alpha(theme.palette.primary.main, 0.05) : theme.palette.surface.column,
        transition: "border-color 140ms ease, background-color 140ms ease",
      })}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.875, px: 1.5, py: 1.125, flexShrink: 0 }}>
        <Box
          component="span"
          sx={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            backgroundColor: columna.color || "primary.main",
            flexShrink: 0,
          }}
        />
        <Typography sx={{ fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.01em" }}>
          {columna.nombre}
        </Typography>
        <Box
          component="span"
          sx={(theme) => ({
            minWidth: 18,
            height: 18,
            px: "5px",
            borderRadius: "5px",
            display: "grid",
            placeItems: "center",
            backgroundColor: alpha(theme.palette.text.primary, theme.palette.mode === "dark" ? 0.08 : 0.05),
            color: theme.palette.text.secondary,
            ...theme.typography.mono,
            fontSize: "0.625rem",
            lineHeight: 1,
          })}
        >
          {total}
        </Box>

        <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 0.125 }}>
          <Tooltip title={`${etiquetaOrden} · clic para ${siguienteOrden.etiqueta}`}>
            <IconButton
              size="small"
              aria-label={`Orden de la columna ${columna.nombre}: ${etiquetaOrden}. Cambiar a ${siguienteOrden.etiqueta}`}
              aria-pressed={ordenaAlfabetico}
              onClick={() => onCambiarOrden(siguienteOrden.valor)}
              sx={(theme) => ({
                p: 0.25,
                color: ordenaAlfabetico ? theme.palette.primary.main : theme.palette.text.disabled,
                "&:hover": { color: theme.palette.primary.main },
              })}
            >
              {ordenaAlfabetico ? (
                <SortByAlphaRoundedIcon
                  sx={{ fontSize: 15, transform: ordenActivo === "alfabetico_desc" ? "scaleX(-1)" : "none" }}
                />
              ) : (
                <SwapVertRoundedIcon sx={{ fontSize: 15 }} />
              )}
            </IconButton>
          </Tooltip>

          <Tooltip title={`Vigencia: ${etiquetaVigencia}`}>
            <IconButton
              size="small"
              aria-label={`Vigencia de la columna ${columna.nombre}: ${etiquetaVigencia}`}
              aria-haspopup="menu"
              aria-pressed={filtraVigencia}
              onClick={(evento) => setAnclaVigencia(evento.currentTarget)}
              sx={(theme) => ({
                p: 0.25,
                color: filtraVigencia ? theme.palette.primary.main : theme.palette.text.disabled,
                "&:hover": { color: theme.palette.primary.main },
              })}
            >
              <FilterListRoundedIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>

          <Menu
            anchorEl={anclaVigencia}
            open={Boolean(anclaVigencia)}
            onClose={() => setAnclaVigencia(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            slotProps={{ list: { dense: true, sx: { minWidth: 190 } } }}
          >
            {VIGENCIAS.map((opcion) => (
              <MenuItem
                key={opcion.valor}
                selected={opcion.valor === vigenciaActiva}
                onClick={() => {
                  onCambiarVigencia(opcion.valor);
                  setAnclaVigencia(null);
                }}
              >
                {opcion.etiqueta}
              </MenuItem>
            ))}
          </Menu>

          {vencidos > 0 && (
            <Typography
              variant="caption"
              sx={(theme) => ({
                ml: 0.5,
                color: theme.palette.priority.urgente.main,
                display: "flex",
                alignItems: "center",
                gap: 0.375,
              })}
            >
              <ScheduleRoundedIcon sx={{ fontSize: 12 }} />
              {vencidos}
            </Typography>
          )}
        </Box>
      </Box>

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          gap: 1,
          px: 1.25,
          pb: 1.25,
          pt: 0.25,
          overflowY: "auto",
          overflowX: "hidden",
          flex: 1,
          minHeight: 60,
        }}
      >

        {visiblesRender.map((ticket, indice) => {
          const arrastrable = puedeMoverTicket(ticket);

          return (
          <Fragment key={ticket.id}>
            {mostrarFantasma && indiceHueco === indice && hueco}
            <Box
              sx={{
                flexShrink: 0,
                animation:
                  destacado === ticket.id
                    ? `${aparecer} 320ms cubic-bezier(0.22, 0.9, 0.24, 1)`
                    : undefined,
              }}
            >
              <TicketCard
                ticket={ticket}
                onAbrir={onAbrir}
                onPointerDown={arrastrable ? onPointerDown : undefined}
                arrastrable={arrastrable}
              />
            </Box>
          </Fragment>
          );
        })}

        {mostrarFantasma && indiceHueco >= visiblesRender.length && hueco}

        {tickets.length > LIMITE_POR_COLUMNA && (
          <Typography variant="caption" sx={{ color: "text.disabled", textAlign: "center", py: 0.5 }}>
            {tickets.length - LIMITE_POR_COLUMNA} tickets más en esta columna
          </Typography>
        )}

        {total === 0 && !mostrarFantasma && (
          <Box
            sx={{
              display: "grid",
              placeItems: "center",
              minHeight: 72,
              borderRadius: "8px",
              border: "1px dashed",
              borderColor: "divider",
            }}
          >
            <Typography variant="caption" sx={{ color: "text.disabled" }}>
              {filtraVigencia ? "Sin tickets con esta vigencia" : "Sin tickets"}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}

/**
 * Tablero operativo sobre `GET /tickets` y `GET /ticket-statuses`.
 * Arrastrar una tarjeta actualiza la columna de forma optimista y sincroniza
 * el estado con `PATCH /tickets/{id}/status`.
 */
export default function TableroPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { datos, cargando, error, recargar } = useAsyncData(cargarTablero, []);

  const [busqueda, setBusqueda] = useState("");
  const [responsable, setResponsable] = useState(null);
  const [ocultarSinAsignar, setOcultarSinAsignar] = useState(false);
  const [preferencias, setPreferencias] = useState({});
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [overrides, setOverrides] = useState({});
  const [aviso, setAviso] = useState(null);
  const [destacado, setDestacado] = useState(null);
  const [resolucionPendiente, setResolucionPendiente] = useState(null);
  const [guardandoResolucion, setGuardandoResolucion] = useState(false);
  const [errorResolucion, setErrorResolucion] = useState(null);

  const tableroRef = useRef(null);
  const preferenciasAplicadas = useRef(false);
  const rol = normalizarRol(user?.company_role || user?.role);
  const esGestor = rol === "admin" || rol === "supervisor";
  const esAgente = rol === "agent";
  const puedeMover = esGestor || esAgente;

  const base = useMemo(() => datos?.tickets ?? [], [datos]);
  const columnas = datos?.columnas ?? [];
  const agentes = (datos?.agentes ?? []).slice(0, 6);

  const tickets = useMemo(
    () => base.map((ticket) => (overrides[ticket.id] ? { ...ticket, ...overrides[ticket.id] } : ticket)),
    [base, overrides],
  );

  const sinAsignar = useMemo(
    () => tickets.filter((ticket) => ticket.responsableId == null).length,
    [tickets],
  );

  // Cada columna tiene su propio orden y su propia vigencia; lo que no está
  // guardado cae en los valores por omisión.
  const preferenciaColumna = (columnaId) => ({
    ...PREFERENCIAS_COLUMNA,
    ...(preferencias[String(columnaId)] ?? {}),
  });

  // La preferencia guardada se aplica una sola vez, cuando llega la carga
  // inicial; después manda lo que el usuario elige en pantalla.
  useEffect(() => {
    if (!datos || preferenciasAplicadas.current) return;

    preferenciasAplicadas.current = true;
    setPreferencias(datos.preferencias ?? {});
  }, [datos]);

  const cambiarPreferenciaColumna = async (columnaId, cambio) => {
    const clave = String(columnaId);
    const previo = preferencias;
    const siguiente = {
      ...preferencias,
      [clave]: { ...preferenciaColumna(columnaId), ...cambio },
    };

    setPreferencias(siguiente);
    setAviso(null);

    try {
      await actualizarPreferenciasTablero({ columnas: siguiente });
    } catch (fallo) {
      setPreferencias(previo);
      setAviso(mensajeError(fallo, "No se pudo guardar tu preferencia del tablero."));
    }
  };

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return tickets.filter((ticket) => {
      if (responsable && ticket.responsableId !== responsable) return false;
      if (ocultarSinAsignar && ticket.responsableId == null) return false;
      if (terminos.length === 0) return true;

      const indice = normalizar(
        [
          ticket.folio,
          ticket.titulo,
          ticket.cliente,
          ticket.sistema,
          ticket.categoria,
          ticket.etiquetas?.map((etiqueta) => etiqueta.nombre).join(" "),
          ticket.responsable?.nombre,
        ]
          .filter(Boolean)
          .join(" "),
      );

      return terminos.every((termino) => indice.includes(termino));
    });
  }, [tickets, busqueda, responsable, ocultarSinAsignar]);

  // Orden manual real (campo `position`): es el que se usa para persistir
  // movimientos, aunque la vista esté ordenada alfabéticamente. Aquí también
  // se aplica la vigencia de cada columna.
  const porEstadoManual = useMemo(() => {
    const mapa = new Map();

    filtrados.forEach((ticket) => {
      const { vigencia } = {
        ...PREFERENCIAS_COLUMNA,
        ...(preferencias[String(ticket.estadoId)] ?? {}),
      };
      const estadosVigencia = VIGENCIA_ESTADOS[vigencia] ?? null;

      if (estadosVigencia && !estadosVigencia.includes(ticket.venceEstado ?? "unknown")) return;

      const lista = mapa.get(ticket.estadoId) ?? [];

      lista.push(ticket);
      mapa.set(ticket.estadoId, lista);
    });

    mapa.forEach((lista) =>
      lista.sort(
        (a, c) =>
          (a.posicion ?? 0) - (c.posicion ?? 0) ||
          new Date(c.createdAt).getTime() - new Date(a.createdAt).getTime(),
      ),
    );

    return mapa;
  }, [filtrados, preferencias]);

  // Orden visible por columna: manual o alfabético, sin tocar las posiciones.
  const porEstado = useMemo(() => {
    const mapa = new Map();

    porEstadoManual.forEach((lista, estadoId) => {
      const { orden } = {
        ...PREFERENCIAS_COLUMNA,
        ...(preferencias[String(estadoId)] ?? {}),
      };

      if (orden === "manual") {
        mapa.set(estadoId, lista);
        return;
      }

      const comparador =
        orden === "alfabetico_desc" ? (a, c) => compararAlfabetico(c, a) : compararAlfabetico;

      mapa.set(estadoId, [...lista].sort(comparador));
    });

    return mapa;
  }, [porEstadoManual, preferencias]);

  const visibles = useMemo(() => {
    let total = 0;
    let vencidos = 0;

    porEstado.forEach((lista) => {
      total += lista.length;
      vencidos += lista.filter((ticket) => ticket.venceEstado === "overdue").length;
    });

    return { total, vencidos };
  }, [porEstado]);

  const primerEstadoId = columnas[0]?.id ?? null;

  const puedeMoverTicket = (ticket) => {
    if (esGestor) return true;
    if (!esAgente) return false;

    const propio =
      ticket.responsableId != null && String(ticket.responsableId) === String(user?.id);
    const libre =
      ticket.responsableId == null && String(ticket.estadoId) === String(primerEstadoId);

    return propio || libre;
  };

  const destinoPermitido = (columna) => {
    if (esGestor) return true;

    const nombre = String(columna?.nombre ?? "").toLowerCase();

    return /proceso|resuelto|finalizado|terminado/.test(nombre) && !/cerrado/.test(nombre);
  };

  const destinoEsResolucion = (columna) => {
    const nombre = String(columna?.nombre ?? "").toLowerCase();

    return /resuelto|finalizado|terminado/.test(nombre);
  };

  const aplicarMovimiento = async (ticket, destino, indice, columnaOrigenId, feedback) => {
    const origenId = columnaOrigenId ?? ticket.estadoId;
    const mismoEstado = String(origenId) === String(destino.id);
    const listaOrigen = porEstadoManual.get(Number(origenId)) ?? [];
    const indiceActual = listaOrigen.findIndex((item) => item.id === ticket.id);
    const base = (mismoEstado ? listaOrigen : porEstadoManual.get(destino.id) ?? []).filter(
      (item) => item.id !== ticket.id,
    );
    const ordenManual = preferenciaColumna(destino.id).orden === "manual";

    // Con orden alfabético la posición manual no manda en pantalla: soltar en
    // la misma columna no cambia nada y entrar a otra columna va al final.
    if (mismoEstado && !ordenManual) return true;

    const indiceFinal = ordenManual
      ? Math.max(0, Math.min(Number.isInteger(indice) ? indice : base.length, base.length))
      : base.length;

    if (mismoEstado && indiceFinal === indiceActual) return true;

    const movido = {
      ...ticket,
      estadoId: Number(destino.id),
      estado: destino.nombre,
      estadoColor: destino.color,
    };
    const listaFinal = [...base];

    listaFinal.splice(indiceFinal, 0, movido);

    const cambios = {};

    listaFinal.forEach((item, posicion) => {
      cambios[item.id] = {
        ...(overrides[item.id] ?? {}),
        estadoId: Number(destino.id),
        estado: destino.nombre,
        estadoColor: destino.color,
        posicion,
      };
    });

    if (!mismoEstado) {
      listaOrigen
        .filter((item) => item.id !== ticket.id)
        .forEach((item, posicion) => {
          cambios[item.id] = { ...(overrides[item.id] ?? {}), posicion };
        });
    }

    setAviso(null);
    setOverrides((previo) => ({ ...previo, ...cambios }));
    setDestacado(ticket.id);
    window.setTimeout(() => setDestacado(null), 700);

    try {
      await cambiarEstadoTicket(ticket.id, destino.id, indiceFinal, feedback);
      recargar();

      return true;
    } catch (fallo) {
      setOverrides((previo) => {
        const copia = { ...previo };

        Object.keys(cambios).forEach((id) => {
          delete copia[id];
        });

        return copia;
      });
      setAviso(mensajeError(fallo, "No se pudo mover el ticket."));

      return false;
    }
  };

  const moverTicket = async (ticket, columnaId, indice, columnaOrigenId) => {
    const destino = columnas.find((opcion) => String(opcion.id) === String(columnaId));

    if (!destino) return;

    if (!puedeMoverTicket(ticket)) {
      setAviso("Solo puedes mover los tickets asignados a ti.");
      return;
    }

    if (!destinoPermitido(destino)) {
      setAviso("El cierre del ticket lo realiza un administrador o supervisor.");
      return;
    }

    if (esAgente && destinoEsResolucion(destino)) {
      setErrorResolucion(null);
      setResolucionPendiente({ ticket, destino, indice, columnaOrigenId });
      return;
    }

    await aplicarMovimiento(ticket, destino, indice, columnaOrigenId, null);
  };

  const confirmarResolucion = async (feedback) => {
    if (!resolucionPendiente) return;

    const { ticket, destino, indice, columnaOrigenId } = resolucionPendiente;

    setGuardandoResolucion(true);
    setErrorResolucion(null);

    const aplicado = await aplicarMovimiento(ticket, destino, indice, columnaOrigenId, feedback);

    setGuardandoResolucion(false);

    if (aplicado) setResolucionPendiente(null);
    else setErrorResolucion("No se pudo resolver el ticket. Revisa el mensaje e inténtalo de nuevo.");
  };
  const { iniciar, arrastre, columnaDestino, indiceDestino, overlayRef } = useArrastreTicket({
    habilitado: puedeMover && !cargando,
    onSoltar: moverTicket,
    onArrastrar: () => {
      ultimoArrastreRef.current = performance.now();
    },
    contenedorRef: tableroRef,
  });

  const ultimoArrastreRef = useRef(0);
  const abrirTicket = (ticket) => {
    if (performance.now() - ultimoArrastreRef.current < 350) return;

    navigate(`/tickets/${ticket.id}`);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Box sx={{ px: 3, pt: 2.5, pb: 2 }}>
        <PageHeader
          titulo="Tablero"
          descripcion={`${visibles.total} tickets · ${visibles.vencidos} vencidos${puedeMover ? " · arrastra una tarjeta para cambiar de estado" : ""}`}
        >
          <SearchField
            valor={busqueda}
            onChange={setBusqueda}
            placeholder="Buscar folio, cliente o etiqueta"
            ancho={240}
          />

          {esGestor && sinAsignar > 0 && (
            <Tooltip
              title={
                ocultarSinAsignar
                  ? "Mostrar los tickets sin responsable"
                  : "Ocultar los tickets sin responsable"
              }
            >
              <Chip
                size="small"
                clickable
                label={
                  ocultarSinAsignar
                    ? `Sin asignar ocultos (${sinAsignar})`
                    : `Sin asignar · ${sinAsignar}`
                }
                onClick={() => setOcultarSinAsignar((previo) => !previo)}
                variant={ocultarSinAsignar ? "filled" : "outlined"}
                sx={
                  ocultarSinAsignar
                    ? (theme) => ({
                        backgroundColor: theme.palette.action.selected,
                        color: theme.palette.primary.main,
                      })
                    : undefined
                }
              />
            </Tooltip>
          )}

          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.75 }}>
            {agentes.map((agente) => {
              const activo = responsable === agente.id;
              const tono = tonoAvatar(agente.id);

              return (
                <Tooltip key={agente.id} title={`${agente.nombre}${activo ? " · quitar filtro" : ""}`}>
                  <Box
                    component="button"
                    type="button"
                    aria-pressed={activo}
                    aria-label={`Filtrar por ${agente.nombre}`}
                    onClick={() => setResponsable(activo ? null : agente.id)}
                    sx={(theme) => ({
                      p: 0,
                      border: "none",
                      background: "transparent",
                      borderRadius: "50%",
                      lineHeight: 0,
                      cursor: "pointer",
                      opacity: responsable && !activo ? 0.45 : 1,
                      boxShadow: activo
                        ? `0 0 0 2px ${theme.palette.background.default}, 0 0 0 4px ${theme.palette.primary.main}`
                        : "none",
                      transition: "opacity 120ms ease, box-shadow 120ms ease",
                      "&:hover": { opacity: 1 },
                    })}
                  >
                    <Box
                      sx={(theme) => ({
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        display: "grid",
                        placeItems: "center",
                        fontSize: "0.625rem",
                        fontWeight: 600,
                        backgroundColor: theme.palette.soft[tono].bg,
                        color: theme.palette.soft[tono].fg,
                      })}
                    >
                      {agente.iniciales}
                    </Box>
                  </Box>
                </Tooltip>
              );
            })}
          </Box>

          <Tooltip title="Actualizar">
            <IconButton onClick={recargar} aria-label="Actualizar tablero">
              <RefreshRoundedIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>

          <Button
            variant="contained"
            startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
            onClick={() => setNuevoAbierto(true)}
          >
            Nuevo ticket
          </Button>
        </PageHeader>

        {(error || aviso) && (
          <Panel sx={{ p: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
            <Aviso>{aviso ?? error}</Aviso>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setAviso(null);
                if (error) recargar();
              }}
            >
              {error ? "Reintentar" : "Cerrar"}
            </Button>
          </Panel>
        )}
      </Box>

      <Box
        ref={tableroRef}
        sx={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          gap: 2,
          px: 3,
          pb: 2.5,
          alignItems: "stretch",
          overflowX: "auto",
          overflowY: "hidden",
        }}
      >
        {cargando &&
          Array.from({ length: 4 }).map((_, indice) => (
            <Box
              key={`esqueleto-${indice}`}
              sx={{
                flex: "0 0 310px",
                border: 1,
                borderColor: "divider",
                borderRadius: "12px",
                backgroundColor: "surface.column",
                p: 1.5,
              }}
            >
              <Skeleton variant="text" width={90} height={20} />
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1, mt: 1 }}>
                {Array.from({ length: 3 }).map((__, posicion) => (
                  <Skeleton key={posicion} variant="rounded" height={86} sx={{ borderRadius: "10px" }} />
                ))}
              </Box>
            </Box>
          ))}

        {!cargando &&
          columnas.map((columna) => (
            <Columna
              key={columna.id}
              columna={columna}
              tickets={porEstado.get(columna.id) ?? []}
              total={(porEstado.get(columna.id) ?? []).length}
              onAbrir={abrirTicket}
              onPointerDown={iniciar}
              puedeMoverTicket={puedeMoverTicket}
              esDestino={
                String(columnaDestino) === String(columna.id) &&
                Boolean(arrastre) &&
                destinoPermitido(columna)
              }
              altoFantasma={arrastre?.alto ?? 72}
              hayArrastre={Boolean(arrastre) && !arrastre?.soltando}
              indiceFantasma={indiceDestino}
              ticketArrastradoId={arrastre?.ticket?.id ?? null}
              destacado={destacado}
              huecoAlFinal={preferenciaColumna(columna.id).orden !== "manual"}
              preferencia={preferenciaColumna(columna.id)}
              onCambiarOrden={(valor) => cambiarPreferenciaColumna(columna.id, { orden: valor })}
              onCambiarVigencia={(valor) => cambiarPreferenciaColumna(columna.id, { vigencia: valor })}
            />
          ))}
      </Box>

      {arrastre &&
        createPortal(
          <Box
            ref={overlayRef}
            aria-hidden="true"
            sx={{
              position: "fixed",
              left: 0,
              top: 0,
              width: arrastre.ancho,
              zIndex: 1500,
              pointerEvents: "none",
              willChange: "transform",
              visibility: "visible",
            }}
          >
            <Box
              sx={(theme) => ({
                animation: `${elevar} 170ms cubic-bezier(0.2, 0.8, 0.2, 1)`,
                borderRadius: "10px",
                outline: `1px solid ${alpha(theme.palette.primary.main, 0.35)}`,
                outlineOffset: 0,
              })}
            >
              <TicketCard ticket={arrastre.ticket} />
            </Box>
          </Box>,
          document.body,
        )}

      <TicketFormDialog
        abierto={nuevoAbierto}
        onCerrar={() => setNuevoAbierto(false)}
        onCreado={() => {
          setNuevoAbierto(false);
          recargar();
        }}
      />

      <ResolverTicketDialog
        key={resolucionPendiente?.ticket?.id ?? "sin-ticket"}
        abierto={Boolean(resolucionPendiente)}
        ticket={resolucionPendiente?.ticket}
        guardando={guardandoResolucion}
        error={errorResolucion}
        onCerrar={() => {
          setResolucionPendiente(null);
          setErrorResolucion(null);
        }}
        onConfirmar={confirmarResolucion}
      />
    </Box>
  );
}
