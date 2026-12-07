import { useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Dialog,
  Divider,
  IconButton,
  Typography,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import { COLUMNAS } from "../services/scrumService";

const formatoFecha = new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short" });

const fechaCorta = (valor) => (valor ? formatoFecha.format(new Date(valor)) : "Sin fecha");

function Dato({ etiqueta, children }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="overline" sx={{ color: "text.disabled", display: "block" }}>
        {etiqueta}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minHeight: 22 }}>{children}</Box>
    </Box>
  );
}

/**
 * Detalle read-only del ticket + transición de estado validada por el servicio.
 * `onMover` devuelve un mensaje de error o `null` si la transición se aplicó.
 */
export default function TicketDetailDialog({ ticket, abierto, onCerrar, onMover }) {
  const [error, setError] = useState(null);

  if (!ticket) return null;

  const vencido = ticket.due_at && ticket.estado !== "done" && new Date(ticket.due_at) < new Date();

  const mover = (estado) => {
    const mensaje = onMover(ticket, estado);

    setError(mensaje ?? null);
  };

  return (
    <Dialog
      open={abierto}
      onClose={onCerrar}
      aria-labelledby="ticket-detalle-titulo"
      slotProps={{ paper: { sx: { width: 460, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ p: 2.5, pb: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Typography sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
              {ticket.folio}
            </Typography>
            <Box
              component="span"
              sx={(theme) => ({
                display: "inline-flex",
                alignItems: "center",
                gap: 0.5,
                px: 0.75,
                height: 20,
                borderRadius: "5px",
                backgroundColor: theme.palette.priority[ticket.prioridad.clave]?.soft,
                color: theme.palette.priority[ticket.prioridad.clave]?.main,
                fontSize: "0.6875rem",
                fontWeight: 500,
              })}
            >
              {ticket.prioridad.nombre}
            </Box>
          </Box>
          <IconButton size="small" onClick={onCerrar} aria-label="Cerrar detalle">
            <CloseRoundedIcon sx={{ fontSize: 17 }} />
          </IconButton>
        </Box>

        <Typography id="ticket-detalle-titulo" variant="h3" sx={{ mb: 1.25 }}>
          {ticket.titulo}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Box
            component="span"
            sx={(theme) => {
              const tono = theme.palette.soft[ticket.etiqueta.color] ?? theme.palette.soft.slate;

              return {
                px: 0.875,
                py: "2px",
                borderRadius: "5px",
                backgroundColor: tono.bg,
                color: tono.fg,
                fontSize: "0.6875rem",
                fontWeight: 500,
              };
            }}
          >
            {ticket.etiqueta.nombre}
          </Box>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {ticket.categoria?.nombre} · {ticket.sistema?.nombre}
          </Typography>
        </Box>

        {ticket.descripcion && (
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 1.5 }}>
            {ticket.descripcion}
          </Typography>
        )}
      </Box>

      <Divider />

      <Box sx={{ p: 2.5, display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px 16px" }}>
        <Dato etiqueta="Responsable">
          {ticket.responsable ? (
            <>
              <Avatar
                sx={(theme) => {
                  const tono = theme.palette.soft[ticket.responsable.color] ?? theme.palette.soft.slate;

                  return {
                    width: 22,
                    height: 22,
                    fontSize: "0.625rem",
                    backgroundColor: tono.bg,
                    color: tono.fg,
                  };
                }}
              >
                {ticket.responsable.iniciales}
              </Avatar>
              <Typography variant="body2">{ticket.responsable.nombre_completo}</Typography>
            </>
          ) : (
            <Typography variant="body2" sx={{ color: "text.disabled" }}>
              Sin asignar
            </Typography>
          )}
        </Dato>

        <Dato etiqueta="Story points">
          <Typography variant="body2">{ticket.story_points} pts</Typography>
        </Dato>

        <Dato etiqueta="Sprint">
          <Typography variant="body2">Sprint {ticket.sprint_id}</Typography>
        </Dato>

        <Dato etiqueta={vencido ? "Vencido" : "Vence"}>
          <Typography variant="body2" sx={{ color: vencido ? "priority.urgente.main" : "text.primary" }}>
            {fechaCorta(ticket.due_at)}
          </Typography>
        </Dato>
      </Box>

      <Divider />

      <Box sx={{ p: 2.5 }}>
        <Typography variant="overline" sx={{ color: "text.disabled" }}>
          Mover a
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
          {COLUMNAS.map((columna) => {
            const actual = ticket.estado === columna.id;

            return (
              <Button
                key={columna.id}
                size="small"
                variant={actual ? "contained" : "outlined"}
                onClick={() => mover(columna.id)}
                disabled={actual}
                startIcon={
                  <Box
                    component="span"
                    sx={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      backgroundColor: `status.${columna.id}`,
                    }}
                  />
                }
                sx={{ flex: "1 1 auto" }}
              >
                {columna.nombre}
              </Button>
            );
          })}
        </Box>

        {error && (
          <Typography variant="caption" sx={{ display: "block", mt: 1, color: "priority.urgente.main" }}>
            {error}
          </Typography>
        )}

        {ticket.historial?.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="overline" sx={{ color: "text.disabled" }}>
              Último movimiento
            </Typography>
            <Typography variant="caption" sx={{ display: "block", color: "text.secondary" }}>
              {ticket.historial[ticket.historial.length - 1].actor.nombre} ·{" "}
              {ticket.historial[ticket.historial.length - 1].estado_anterior ?? "creado"} →{" "}
              {ticket.historial[ticket.historial.length - 1].estado_nuevo} ·{" "}
              {fechaCorta(ticket.historial[ticket.historial.length - 1].ocurrido_en)}
            </Typography>
          </Box>
        )}
      </Box>
    </Dialog>
  );
}
