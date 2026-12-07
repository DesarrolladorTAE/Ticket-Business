import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, IconButton, Skeleton, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";

import { listarAgentes, listarEstados, listarTickets } from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import { PageHeader, Panel, SearchField, Aviso, EmptyState, tonoAvatar } from "../ui/kit";
import TicketCard from "../components/TicketCard";
import TicketFormDialog from "../components/TicketFormDialog";

const LIMITE_POR_COLUMNA = 60;

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const cargarTablero = async () => {
  const [tickets, estados, agentes] = await Promise.all([
    listarTickets(),
    listarEstados().catch(() => []),
    listarAgentes()
      .then((resultado) => resultado.filas)
      .catch(() => []),
  ]);

  const columnas =
    estados.length > 0
      ? [...estados].sort((a, b) => a.id - b.id)
      : Array.from(new Map(tickets.map((ticket) => [ticket.estadoId, { id: ticket.estadoId, nombre: ticket.estado }])).values());

  return { tickets, columnas, agentes };
};

function Columna({ columna, tickets, total, onAbrir }) {
  const visibles = tickets.slice(0, LIMITE_POR_COLUMNA);
  const vencidos = tickets.filter((ticket) => ticket.venceEstado === "overdue").length;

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

        {vencidos > 0 && (
          <Typography
            variant="caption"
            sx={(theme) => ({
              ml: "auto",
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
        {visibles.map((ticket) => (
          <TicketCard key={ticket.id} ticket={ticket} onAbrir={onAbrir} />
        ))}

        {tickets.length > LIMITE_POR_COLUMNA && (
          <Typography variant="caption" sx={{ color: "text.disabled", textAlign: "center", py: 0.5 }}>
            {tickets.length - LIMITE_POR_COLUMNA} tickets más en esta columna
          </Typography>
        )}

        {total === 0 && (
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
        )}
      </Box>
    </Box>
  );
}

/**
 * Tablero operativo sobre `GET /tickets` y `GET /ticket-statuses`: las columnas
 * son los estados reales de la empresa, no una lista fija del cliente.
 */
export default function TableroPage() {
  const navigate = useNavigate();
  const { datos, cargando, error, recargar } = useAsyncData(cargarTablero, []);
  const [busqueda, setBusqueda] = useState("");
  const [responsable, setResponsable] = useState(null);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);

  const tickets = useMemo(() => datos?.tickets ?? [], [datos]);
  const columnas = datos?.columnas ?? [];
  const agentes = (datos?.agentes ?? []).slice(0, 6);

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return tickets.filter((ticket) => {
      if (responsable && ticket.responsableId !== responsable) return false;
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
  }, [tickets, busqueda, responsable]);

  const porEstado = useMemo(() => {
    const mapa = new Map();

    filtrados.forEach((ticket) => {
      const lista = mapa.get(ticket.estadoId) ?? [];

      lista.push(ticket);
      mapa.set(ticket.estadoId, lista);
    });

    return mapa;
  }, [filtrados]);

  const vencidos = filtrados.filter((ticket) => ticket.venceEstado === "overdue").length;

  const abrirTicket = (ticket) => navigate(`/tickets/${ticket.id}`);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Box sx={{ px: 3, pt: 2.5, pb: 2 }}>
        <PageHeader
          titulo="Tablero"
          descripcion={`${filtrados.length} tickets · ${vencidos} vencidos · actualizado ${new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}`}
        >
          <SearchField
            valor={busqueda}
            onChange={setBusqueda}
            placeholder="Buscar folio, cliente o etiqueta"
            ancho={240}
          />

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

        {error && (
          <Panel sx={{ p: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
            <Aviso>{error}</Aviso>
            <Button size="small" variant="outlined" onClick={recargar}>
              Reintentar
            </Button>
          </Panel>
        )}
      </Box>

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
            />
          ))}

        {!cargando && columnas.length === 0 && (
          <Panel sx={{ width: "100%" }}>
            <EmptyState
              titulo="Sin estados configurados"
              descripcion="Crea los estados del flujo en la base de la empresa para ver el tablero."
            />
          </Panel>
        )}
      </Box>

      <TicketFormDialog
        abierto={nuevoAbierto}
        onCerrar={() => setNuevoAbierto(false)}
        onCreado={() => {
          setNuevoAbierto(false);
          recargar();
        }}
      />
    </Box>
  );
}
