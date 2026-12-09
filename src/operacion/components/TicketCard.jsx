import { memo } from "react";
import { Avatar, AvatarGroup, Box, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";

import EventRoundedIcon from "@mui/icons-material/EventRounded";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";

import { PriorityBars, TagChip, fechaCorta, tonoAvatar } from "../ui/kit";

/**
 * Tarjeta del tablero: folio + prioridad, título, una etiqueta y vencimiento
 * con responsable. Sin story points porque el modelo real no los guarda.
 *
 * `arrastrando` deja un hueco fantasma en la columna de origen mientras el
 * overlay flotante sigue al puntero.
 */
function TicketCard({ ticket, onAbrir, onPointerDown, arrastrando = false, arrastrable = false }) {
  const etiqueta = ticket.etiquetas?.[0] ?? null;
  const asignados = ticket.asignados ?? (ticket.responsable ? [ticket.responsable] : []);

  /*
   * Cliente(s) al que va dirigido el ticket. El API devuelve `cliente` y
   * `clienteId`; se acepta también un arreglo por si el contrato crece.
   */
  const clientes = (Array.isArray(ticket.clientes)
    ? ticket.clientes
    : [ticket.cliente]
  )
    .map((cliente) =>
      typeof cliente === "string" ? cliente : cliente?.nombre ?? null,
    )
    .filter(Boolean);

  const clienteTexto = clientes.length > 0 ? clientes.join(", ") : "Sin cliente";

  const abrir = () => onAbrir?.(ticket);
  const conTeclado = (evento) => {
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      abrir();
    }
  };

  const finalizado = /resuelt|cerrad|finaliz/i.test(ticket.estado);
  const vencido = ticket.venceEstado === "overdue" && !finalizado;

  return (
    <Box
      component="article"
      role="button"
      tabIndex={0}
      aria-label={`${ticket.folio}: ${ticket.titulo}`}
      data-ticket-id={ticket.id}
      onClick={abrir}
      onKeyDown={conTeclado}
      onDragStart={(evento) => evento.preventDefault()}
      onPointerDown={onPointerDown ? (evento) => onPointerDown(evento, ticket) : undefined}
      sx={(theme) => ({
        display: "flex",
        flexDirection: "column",
        gap: 0.75,
        padding: "10px 12px 11px",
        borderRadius: "10px",
        border: `1px ${arrastrando ? "dashed" : "solid"} ${theme.palette.divider}`,
        backgroundColor: theme.palette.surface.card,
        cursor: arrastrable ? "grab" : "pointer",
        opacity: arrastrando ? 0.32 : 1,
        touchAction: arrastrable ? "none" : "auto",
        transition: "border-color 140ms ease, opacity 120ms ease",
        "&:active": arrastrable ? { cursor: "grabbing" } : undefined,
        "&:hover": arrastrando
          ? undefined
          : {
              borderColor: alpha(theme.palette.text.primary, theme.palette.mode === "dark" ? 0.32 : 0.22),
            },
        "&:focus-visible": {
          outline: `2px solid ${alpha(theme.palette.primary.main, 0.55)}`,
          outlineOffset: 1,
        },
      })}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography
          component="span"
          sx={(theme) => ({ ...theme.typography.mono, color: theme.palette.text.secondary, lineHeight: 1 })}
        >
          {ticket.folio}
        </Typography>
        <Tooltip title={`Prioridad ${ticket.prioridad}`}>
          <Box component="span" sx={{ display: "inline-flex" }}>
            <PriorityBars nombre={ticket.prioridad} />
          </Box>
        </Tooltip>
      </Box>

      <Typography
        component="h3"
        sx={(theme) => ({
          fontSize: "0.875rem",
          fontWeight: 500,
          lineHeight: 1.4,
          color: theme.palette.text.primary,
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          overflow: "hidden",
        })}
      >
        {ticket.titulo}
      </Typography>

      <Tooltip title={`Cliente: ${clienteTexto}`}>
        <Box
          sx={(theme) => ({
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            minWidth: 0,
            color: clientes.length > 0 ? theme.palette.text.secondary : theme.palette.text.disabled,
            fontSize: "0.6875rem",
            lineHeight: 1.3,
          })}
        >
          <PersonOutlineRoundedIcon sx={{ fontSize: 13, flexShrink: 0 }} />

          <Typography
            component="span"
            sx={{
              fontSize: "inherit",
              color: "inherit",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              minWidth: 0,
            }}
          >
            {clienteTexto}
          </Typography>
        </Box>
      </Tooltip>

      {etiqueta ? (
        <Box sx={{ display: "flex" }}>
          <TagChip nombre={etiqueta.nombre} color={etiqueta.color} />
        </Box>
      ) : (
        ticket.categoria && (
          <Box sx={{ display: "flex" }}>
            <TagChip nombre={ticket.categoria} />
          </Box>
        )
      )}

      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mt: 0.25 }}>
        <Tooltip title={ticket.venceEtiqueta ?? "Sin vencimiento"}>
          <Box
            component="span"
            sx={(theme) => ({
              display: "inline-flex",
              alignItems: "center",
              gap: 0.5,
              height: 20,
              px: "6px",
              borderRadius: "5px",
              backgroundColor: alpha(
                vencido ? theme.palette.priority.urgente.main : theme.palette.text.primary,
                vencido ? 0.12 : theme.palette.mode === "dark" ? 0.07 : 0.045,
              ),
              color: vencido ? theme.palette.priority.urgente.main : theme.palette.text.secondary,
              fontSize: "0.6875rem",
              lineHeight: 1,
            })}
          >
            <EventRoundedIcon sx={{ fontSize: 12 }} />
            {ticket.vence ? fechaCorta(ticket.vence) : "Sin fecha"}
          </Box>
        </Tooltip>

        <Tooltip
          title={
            asignados.length > 0
              ? asignados.map((asignado) => asignado.nombre).join(", ")
              : "Sin responsable"
          }
        >
          <AvatarGroup
            max={2}
            total={asignados.length}
            sx={{
              "& .MuiAvatar-root": {
                width: 24,
                height: 24,
                fontSize: "0.625rem",
                fontWeight: 600,
                borderColor: "background.paper",
              },
            }}
          >
            {asignados.map((asignado) => (
              <Avatar
                key={asignado.id}
                src={asignado.avatar || undefined}
                alt={asignado.nombre ?? "Usuario"}
                sx={(theme) => {
                  const tono = tonoAvatar(asignado.id);

                  return {
                    backgroundColor: theme.palette.soft[tono].bg,
                    color: theme.palette.soft[tono].fg,
                  };
                }}
              >
                {asignado.iniciales ?? "—"}
              </Avatar>
            ))}

            {asignados.length === 0 && (
              <Avatar sx={{ fontSize: "0.625rem" }}>—</Avatar>
            )}
          </AvatarGroup>
        </Tooltip>
      </Box>
    </Box>
  );
}

export default memo(TicketCard);
