import { memo } from "react";
import { Avatar, Box, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";



/**
 * Tarjeta de ticket · 4 datos, nada más:
 * folio + prioridad · título (2 líneas) · una etiqueta · puntos + responsable.
 *
 * Presentacional y memoizada: no conoce el store ni las transiciones.
 */
const NIVEL_PRIORIDAD = { urgente: 3, alta: 3, media: 2, baja: 1 };

/** Barras de prioridad (1–3) en lugar de chevrons: no se confunden con acordeones. */
function BarrasPrioridad({ nivel }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ display: "inline-flex", alignItems: "flex-end", gap: "2px", height: 10 }}
    >
      {[3, 6, 9].map((altura, indice) => (
        <Box
          key={altura}
          component="span"
          sx={{
            width: 2,
            height: altura,
            borderRadius: "1px",
            backgroundColor: "currentColor",
            opacity: indice < nivel ? 1 : 0.26,
          }}
        />
      ))}
    </Box>
  );
}

function TicketCard({ ticket, onAbrir }) {
  const prioridad = ticket.prioridad ?? { clave: "media", nombre: "Media" };
  const etiqueta = ticket.etiqueta ?? null;
  const responsable = ticket.responsable ?? null;

  const abrir = () => onAbrir?.(ticket);
  const abrirConTeclado = (evento) => {
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      abrir();
    }
  };

  return (
    <Box
      component="article"
      role="button"
      tabIndex={0}
      aria-label={`${ticket.folio}: ${ticket.titulo}`}
      onClick={abrir}
      onKeyDown={abrirConTeclado}
      sx={(theme) => ({
        display: "flex",
        flexDirection: "column",
        gap: 0.75,
        padding: "10px 12px 11px",
        borderRadius: "10px",
        border: `1px solid ${theme.palette.divider}`,
        backgroundColor: theme.palette.surface.card,
        cursor: "pointer",
        transition: "border-color 140ms ease, background-color 140ms ease",
        "&:hover": {
          borderColor: alpha(theme.palette.text.primary, theme.palette.mode === "dark" ? 0.32 : 0.22),
        },
        "&:focus-visible": {
          outline: `2px solid ${alpha(theme.palette.primary.main, 0.55)}`,
          outlineOffset: 1,
        },
      })}
    >
      {/* Header: folio monoespaciado + prioridad */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography
          component="span"
          sx={(theme) => ({
            ...theme.typography.mono,
            color: theme.palette.text.secondary,
            lineHeight: 1,
          })}
        >
          {ticket.folio}
        </Typography>

        <Tooltip title={`Prioridad ${prioridad.nombre}`}>
          <Box
            component="span"
            sx={(theme) => ({
              display: "inline-flex",
              alignItems: "center",
              color: theme.palette.priority[prioridad.clave]?.main ?? theme.palette.text.secondary,
            })}
          >
            <BarrasPrioridad nivel={NIVEL_PRIORIDAD[prioridad.clave] ?? 2} />
          </Box>
        </Tooltip>
      </Box>

      {/* Título: máximo dos líneas */}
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

      {/* Etiqueta única, fondo pastel sin borde */}
      {etiqueta && (
        <Box
          component="span"
          sx={(theme) => {
            const tono = theme.palette.soft[etiqueta.color] ?? theme.palette.soft.slate;

            return {
              alignSelf: "flex-start",
              maxWidth: "100%",
              padding: "2px 7px",
              borderRadius: "5px",
              backgroundColor: tono.bg,
              color: tono.fg,
              fontSize: "0.6875rem",
              fontWeight: 500,
              lineHeight: 1.5,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            };
          }}
        >
          {etiqueta.nombre}
        </Box>
      )}

      {/* Footer: story points + avatar 24px */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mt: 0.25 }}>
        <Box
          component="span"
          sx={(theme) => ({
            display: "inline-flex",
            alignItems: "center",
            height: 20,
            paddingInline: "6px",
            borderRadius: "5px",
            backgroundColor: alpha(theme.palette.text.primary, theme.palette.mode === "dark" ? 0.07 : 0.045),
            color: theme.palette.text.secondary,
            ...theme.typography.mono,
            lineHeight: 1,
          })}
        >
          {ticket.story_points} pts
        </Box>

        <Tooltip title={responsable ? `${responsable.nombre_completo} · ${responsable.rol}` : "Sin responsable"}>
          <Avatar
            alt={responsable?.nombre_completo ?? "Sin responsable"}
            sx={(theme) => {
              const tono = theme.palette.soft[responsable?.color] ?? theme.palette.soft.slate;

              return {
                width: 24,
                height: 24,
                fontSize: "0.625rem",
                fontWeight: 600,
                backgroundColor: tono.bg,
                color: tono.fg,
              };
            }}
          >
            {responsable?.iniciales ?? "—"}
          </Avatar>
        </Tooltip>
      </Box>
    </Box>
  );
}

export default memo(TicketCard);
