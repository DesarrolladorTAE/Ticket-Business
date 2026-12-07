import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  Avatar,
  Box,
  Button,
  IconButton,
  InputAdornment,
  LinearProgress,
  Menu,
  MenuItem,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";

import TicketCard from "./TicketCard";
import TicketDetailDialog from "./TicketDetailDialog";
import NuevoTicketDialog from "./NuevoTicketDialog";
import {
  COLUMNAS,
  SPRINTS,
  agruparPorColumna,
  calcularMetricasTablero,
  diasRestantesSprint,
  EQUIPO,
  filtrarTickets,
  scrumStore,
} from "../services/scrumService";

const ES_MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const ATAJO_BUSQUEDA = ES_MAC ? "⌘K" : "Ctrl K";

const formatoCorto = new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short" });

/* -------------------------------------------------------------------------- */

function IndicadorSprint({ sprint, dias, abrirMenu, menuAbierto }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
      <Button
        variant="text"
        onClick={abrirMenu}
        aria-haspopup="listbox"
        aria-expanded={menuAbierto}
        endIcon={<KeyboardArrowDownRoundedIcon sx={{ fontSize: 16 }} />}
        sx={{
          color: "text.primary",
          fontWeight: 600,
          fontSize: "0.8125rem",
          px: 0.75,
          minHeight: 30,
          gap: 0.75,
          "& .MuiButton-endIcon": { ml: 0.25, color: "text.disabled" },
        }}
      >
        {sprint.nombre}
        <Box
          component="span"
          sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, ml: 0.25 }}
        >
          <Box component="span" sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: "primary.main" }} />
          <Box
            component="span"
            sx={{ fontSize: "0.75rem", fontWeight: 500, color: "text.secondary", textTransform: "capitalize" }}
          >
            {sprint.estado}
          </Box>
        </Box>
      </Button>

      <Box sx={{ width: "1px", height: 16, backgroundColor: "divider" }} />

      <Box
        sx={{
          display: { xs: "none", md: "flex" },
          alignItems: "center",
          gap: 0.5,
          color: "text.secondary",
        }}
      >
        <ScheduleRoundedIcon sx={{ fontSize: 13 }} />
        <Typography variant="caption" sx={{ whiteSpace: "nowrap" }}>
          {dias} {dias === 1 ? "día restante" : "días restantes"}
        </Typography>
      </Box>
    </Box>
  );
}

function FiltroResponsables({ activo, onSeleccionar }) {
  return (
    <Box
      role="group"
      aria-label="Filtrar por responsable"
      sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 0.75 }}
    >
      {EQUIPO.map((persona) => {
        const seleccionado = activo === persona.id;

        return (
          <Tooltip key={persona.id} title={`${persona.nombre} ${persona.apellido} · ${persona.rol}`}>
            <Box
              component="button"
              type="button"
              aria-pressed={seleccionado}
              aria-label={`Filtrar por ${persona.nombre} ${persona.apellido}`}
              onClick={() => onSeleccionar(seleccionado ? null : persona.id)}
              sx={(theme) => ({
                p: 0,
                border: "none",
                background: "transparent",
                borderRadius: "50%",
                lineHeight: 0,
                cursor: "pointer",
                opacity: activo && !seleccionado ? 0.45 : 1,
                transition: "opacity 120ms ease, box-shadow 120ms ease",
                boxShadow: seleccionado
                  ? `0 0 0 2px ${theme.palette.background.default}, 0 0 0 4px ${theme.palette.primary.main}`
                  : "none",
                "&:hover": { opacity: 1 },
              })}
            >
              <Avatar
                sx={(theme) => {
                  const tono = theme.palette.soft[persona.color] ?? theme.palette.soft.slate;

                  return {
                    width: 26,
                    height: 26,
                    fontSize: "0.625rem",
                    backgroundColor: tono.bg,
                    color: tono.fg,
                  };
                }}
              >
                {persona.nombre.charAt(0)}
                {persona.apellido.charAt(0)}
              </Avatar>
            </Box>
          </Tooltip>
        );
      })}
    </Box>
  );
}

function EncabezadoColumna({ columna, metricas }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 0.875,
        px: 1.5,
        py: 1.125,
        flexShrink: 0,
      }}
    >
      <Box
        component="span"
        sx={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: `status.${columna.id}`, flexShrink: 0 }}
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
        {metricas.total}
      </Box>
      <Typography
        variant="caption"
        sx={(theme) => ({
          ml: "auto",
          color: theme.palette.text.secondary,
          fontFamily: theme.typography.mono.fontFamily,
          fontSize: "0.6875rem",
          whiteSpace: "nowrap",
        })}
      >
        {metricas.storyPoints} pts
      </Typography>
    </Box>
  );
}

function ColumnaTablero({ columna, tickets, metricas, onAbrirTicket }) {
  return (
    <Box
      sx={{
        flex: "0 0 310px",
        width: 310,
        display: "flex",
        flexDirection: "column",
        minHeight: 0,
        maxHeight: "100%",
        borderRadius: "12px",
        border: 1,
        borderColor: "divider",
        backgroundColor: "surface.column",
      }}
    >
      <EncabezadoColumna columna={columna} metricas={metricas} />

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
        {tickets.length === 0 ? (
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
              Sin tickets
            </Typography>
          </Box>
        ) : (
          tickets.map((ticket) => (
            <TicketCard key={ticket.id} ticket={ticket} onAbrir={onAbrirTicket} />
          ))
        )}
      </Box>
    </Box>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Tablero Scrum · Fase 1
 * Consume el store centralizado; no contiene datos propios.
 */
export default function ScrumKanbanBoard({ usuario, modo, onCambiarModo }) {
  const snapshot = useSyncExternalStore(
    scrumStore.subscribe,
    scrumStore.getSnapshot,
    scrumStore.getSnapshot,
  );

  const [busqueda, setBusqueda] = useState("");
  const [responsableActivo, setResponsableActivo] = useState(null);
  const [ticketAbiertoId, setTicketAbiertoId] = useState(null);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);
  const [menuSprint, setMenuSprint] = useState(null);

  const buscarRef = useRef(null);
  const { tickets, sprint } = snapshot;

  useEffect(() => {
    const alPresionar = (evento) => {
      if ((evento.metaKey || evento.ctrlKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        buscarRef.current?.focus();
      }
    };

    window.addEventListener("keydown", alPresionar);

    return () => window.removeEventListener("keydown", alPresionar);
  }, []);

  const visibles = useMemo(
    () => filtrarTickets(tickets, { busqueda, responsableId: responsableActivo }),
    [tickets, busqueda, responsableActivo],
  );

  const grupos = useMemo(() => agruparPorColumna(visibles), [visibles]);
  const metricas = useMemo(() => calcularMetricasTablero(visibles), [visibles]);

  const dias = diasRestantesSprint(sprint);
  const filtrado = visibles.length !== tickets.length;
  const ticketAbierto = tickets.find((ticket) => ticket.id === ticketAbiertoId) ?? null;

  const moverTicket = (ticket, estado) => {
    try {
      scrumStore.moverTicket({
        ticketId: ticket.id,
        estado,
        actor: { id: usuario?.id ?? 0, nombre: usuario?.nombre ?? "Operador" },
      });

      return null;
    } catch (error) {
      return error.message;
    }
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      {/* Top bar del tablero */}
      <Box
        component="header"
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 2,
          px: 3,
          minHeight: 56,
          borderBottom: 1,
          borderColor: "divider",
          backgroundColor: "background.default",
          flexWrap: "nowrap",
        }}
      >
        <IndicadorSprint
          sprint={sprint}
          dias={dias}
          abrirMenu={(evento) => setMenuSprint(evento.currentTarget)}
          menuAbierto={Boolean(menuSprint)}
        />

        <Menu anchorEl={menuSprint} open={Boolean(menuSprint)} onClose={() => setMenuSprint(null)}>
          {SPRINTS.map((opcion) => (
            <MenuItem
              key={opcion.id}
              selected={opcion.id === sprint.id}
              disabled={opcion.estado !== "activo"}
              onClick={() => setMenuSprint(null)}
              sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 0.25 }}
            >
              <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500 }}>{opcion.nombre}</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {formatoCorto.format(new Date(opcion.inicio))} – {formatoCorto.format(new Date(opcion.fin))} ·{" "}
                {opcion.estado}
              </Typography>
            </MenuItem>
          ))}
        </Menu>

        <Box sx={{ ml: "auto", display: "flex", alignItems: "center", gap: 1.5 }}>
          <TextField
            inputRef={buscarRef}
            size="small"
            value={busqueda}
            onChange={(evento) => setBusqueda(evento.target.value)}
            placeholder="Buscar tickets"
            aria-label="Buscar tickets"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRoundedIcon sx={{ fontSize: 16, color: "text.disabled" }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Box
                      component="kbd"
                      sx={(theme) => ({
                        fontFamily: theme.typography.mono.fontFamily,
                        fontSize: "0.625rem",
                        color: theme.palette.text.disabled,
                        border: `1px solid ${theme.palette.divider}`,
                        borderRadius: "4px",
                        px: "4px",
                        py: "1px",
                        lineHeight: 1.4,
                      })}
                    >
                      {ATAJO_BUSQUEDA}
                    </Box>
                  </InputAdornment>
                ),
              },
            }}
            sx={{ width: { xs: 180, lg: 260 }, flexShrink: 0 }}
          />

          <FiltroResponsables activo={responsableActivo} onSeleccionar={setResponsableActivo} />

          <Tooltip title={modo === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
            <IconButton onClick={onCambiarModo} aria-label="Cambiar tema" sx={{ flexShrink: 0 }}>
              {modo === "dark" ? (
                <LightModeRoundedIcon sx={{ fontSize: 18 }} />
              ) : (
                <DarkModeRoundedIcon sx={{ fontSize: 18 }} />
              )}
            </IconButton>
          </Tooltip>

          <Button
            variant="contained"
            startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
            onClick={() => setNuevoAbierto(true)}
            sx={{ flexShrink: 0 }}
          >
            Nuevo Ticket
          </Button>
        </Box>
      </Box>

      {/* Contexto del sprint */}
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 2,
          px: 3,
          pt: 2,
          pb: 1.75,
          flexWrap: "wrap",
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h2" sx={{ fontSize: "0.9375rem" }}>
            Tablero Scrum
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {metricas.totalTickets}
            {filtrado ? ` de ${tickets.length}` : ""} tickets · {metricas.storyPointsTotales} pts ·{" "}
            {Math.round(metricas.progreso * 100)}% completado
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 140 }}>
          <LinearProgress variant="determinate" value={metricas.progreso * 100} sx={{ width: 96 }} />
          <Typography
            sx={(theme) => ({
              fontFamily: theme.typography.mono.fontFamily,
              fontSize: "0.6875rem",
              color: theme.palette.text.secondary,
            })}
          >
            {metricas.porColumna.done.storyPoints}/{metricas.storyPointsTotales} pts
          </Typography>
        </Box>
      </Box>

      {/* Área Kanban con scroll horizontal */}
      <Box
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
        {COLUMNAS.map((columna) => (
          <ColumnaTablero
            key={columna.id}
            columna={columna}
            tickets={grupos[columna.id]}
            metricas={metricas.porColumna[columna.id]}
            onAbrirTicket={(ticket) => setTicketAbiertoId(ticket.id)}
          />
        ))}
      </Box>

      {ticketAbierto && (
        <TicketDetailDialog
          key={ticketAbierto.id}
          ticket={ticketAbierto}
          abierto
          onCerrar={() => setTicketAbiertoId(null)}
          onMover={moverTicket}
        />
      )}

      {nuevoAbierto && (
        <NuevoTicketDialog
          abierto
          onCerrar={() => setNuevoAbierto(false)}
          onCrear={(datos) => {
            scrumStore.agregarTicket(datos);
            setNuevoAbierto(false);
          }}
        />
      )}
    </Box>
  );
}
