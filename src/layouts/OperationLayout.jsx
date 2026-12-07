import { useState } from "react";
import {
  Avatar,
  Box,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from "@mui/material";

import ViewKanbanRoundedIcon from "@mui/icons-material/ViewKanbanRounded";
import FormatListBulletedRoundedIcon from "@mui/icons-material/FormatListBulletedRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import KeyboardDoubleArrowLeftRoundedIcon from "@mui/icons-material/KeyboardDoubleArrowLeftRounded";
import KeyboardDoubleArrowRightRoundedIcon from "@mui/icons-material/KeyboardDoubleArrowRightRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";

const ANCHO_EXPANDIDO = 220;
const ANCHO_COLAPSADO = 64;
const CLAVE_COLAPSADO = "panel-ticket:nav-colapsado";

const NAVEGACION = [
  { id: "sprint", etiqueta: "Active Sprint", Icono: ViewKanbanRoundedIcon },
  { id: "backlog", etiqueta: "Backlog", Icono: FormatListBulletedRoundedIcon },
  { id: "agentes", etiqueta: "Agentes & Webhooks", Icono: HubRoundedIcon },
];

function ItemNavegacion({ item, activo, colapsado, onNavegar }) {
  const { Icono, etiqueta, id } = item;

  const boton = (
    <Box
      component="button"
      type="button"
      onClick={() => onNavegar(id)}
      aria-current={activo ? "page" : undefined}
      aria-label={etiqueta}
      sx={(theme) => ({
        display: "flex",
        alignItems: "center",
        justifyContent: colapsado ? "center" : "flex-start",
        gap: 1.25,
        width: "100%",
        height: 34,
        paddingInline: colapsado ? 0 : 1,
        border: "none",
        borderRadius: "8px",
        background: "transparent",
        cursor: "pointer",
        color: activo ? theme.palette.primary.main : theme.palette.text.secondary,
        backgroundColor: activo
          ? theme.palette.action.selected
          : "transparent",
        transition: "background-color 120ms ease, color 120ms ease",
        "&:hover": {
          color: activo ? theme.palette.primary.main : theme.palette.text.primary,
          backgroundColor: activo
            ? theme.palette.action.selected
            : theme.palette.action.hover,
        },
      })}
    >
      <Icono sx={{ fontSize: 18 }} />
      {!colapsado && (
        <Typography
          component="span"
          sx={{ fontSize: "0.8125rem", fontWeight: activo ? 600 : 500, whiteSpace: "nowrap" }}
        >
          {etiqueta}
        </Typography>
      )}
    </Box>
  );

  return colapsado ? <Tooltip title={etiqueta} placement="right">{boton}</Tooltip> : boton;
}

/**
 * Cascarón operativo: sidebar colapsable + área de contenido.
 * No conoce el tablero; recibe la vista activa y renderiza `children`.
 */
export default function OperationLayout({
  usuario,
  vista,
  onNavegar,
  onCerrarSesion,
  children,
}) {
  const [colapsado, setColapsado] = useState(() => {
    const guardado = localStorage.getItem(CLAVE_COLAPSADO);

    if (guardado === "true" || guardado === "false") return guardado === "true";

    // Por debajo de 1500px las 4 columnas de 310px solo caben con la
    // navegación colapsada; el usuario puede expandirla cuando quiera.
    return window.innerWidth < 1500;
  });
  const [menuUsuario, setMenuUsuario] = useState(null);

  const alternarColapso = () => {
    setColapsado((previo) => {
      const siguiente = !previo;

      localStorage.setItem(CLAVE_COLAPSADO, String(siguiente));

      return siguiente;
    });
  };

  const abrirMenuUsuario = (evento) => setMenuUsuario(evento.currentTarget);
  const cerrarMenuUsuario = () => setMenuUsuario(null);

  const iniciales = String(usuario?.nombre ?? "Operador")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");

  return (
    <Box sx={{ display: "flex", height: "100%", overflow: "hidden", backgroundColor: "background.default" }}>
      <Box
        component="aside"
        sx={{
          width: colapsado ? ANCHO_COLAPSADO : ANCHO_EXPANDIDO,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          backgroundColor: "surface.nav",
          borderRight: 1,
          borderColor: "divider",
          transition: "width 160ms ease",
          overflow: "hidden",
        }}
      >
        {/* Marca */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: colapsado ? "center" : "flex-start",
            gap: 1,
            height: 52,
            paddingInline: colapsado ? 0 : 1.75,
            flexShrink: 0,
          }}
        >
          <Box
            sx={{
              width: 24,
              height: 24,
              borderRadius: "6px",
              backgroundColor: "primary.main",
              color: "#FFFFFF",
              display: "grid",
              placeItems: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            p
          </Box>
          {!colapsado && (
            <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600, letterSpacing: "-0.01em" }}>
              panel-ticket
            </Typography>
          )}
        </Box>

        {/* Navegación */}
        <Box sx={{ px: colapsado ? 1 : 1.25, pb: 1, display: "flex", flexDirection: "column", gap: 0.5 }}>
          {!colapsado && (
            <Typography variant="overline" sx={{ color: "text.disabled", px: 1, pt: 1, pb: 0.5 }}>
              Operación
            </Typography>
          )}
          {NAVEGACION.map((item) => (
            <ItemNavegacion
              key={item.id}
              item={item}
              activo={vista === item.id}
              colapsado={colapsado}
              onNavegar={onNavegar}
            />
          ))}
        </Box>

        <Box sx={{ flex: 1 }} />

        {/* Colapsar */}
        <Box sx={{ px: colapsado ? 1 : 1.25, pb: 1 }}>
          <Tooltip title={colapsado ? "Expandir navegación" : "Colapsar navegación"} placement="right">
            <Box
              component="button"
              type="button"
              onClick={alternarColapso}
              aria-label={colapsado ? "Expandir navegación" : "Colapsar navegación"}
              sx={(theme) => ({
                display: "flex",
                alignItems: "center",
                justifyContent: colapsado ? "center" : "flex-start",
                gap: 1.25,
                width: "100%",
                height: 30,
                px: colapsado ? 0 : 1,
                border: "none",
                borderRadius: "8px",
                background: "transparent",
                color: theme.palette.text.disabled,
                cursor: "pointer",
                "&:hover": { color: theme.palette.text.primary, backgroundColor: theme.palette.action.hover },
              })}
            >
              {colapsado ? (
                <KeyboardDoubleArrowRightRoundedIcon sx={{ fontSize: 17 }} />
              ) : (
                <>
                  <KeyboardDoubleArrowLeftRoundedIcon sx={{ fontSize: 17 }} />
                  <Typography sx={{ fontSize: "0.75rem", fontWeight: 500 }}>Colapsar</Typography>
                </>
              )}
            </Box>
          </Tooltip>
        </Box>

        <Divider />

        {/* Perfil + logout */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            p: 1,
            justifyContent: colapsado ? "center" : "space-between",
          }}
        >
          <Box
            component="button"
            type="button"
            onClick={abrirMenuUsuario}
            aria-label="Menú de usuario"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              minWidth: 0,
              flex: 1,
              border: "none",
              background: "transparent",
              padding: 0,
              cursor: "pointer",
              justifyContent: colapsado ? "center" : "flex-start",
              borderRadius: "8px",
            }}
          >
            <Avatar
              sx={(theme) => ({
                width: 28,
                height: 28,
                backgroundColor: theme.palette.soft.indigo.bg,
                color: theme.palette.soft.indigo.fg,
                fontSize: "0.6875rem",
              })}
            >
              {iniciales || "OP"}
            </Avatar>
            {!colapsado && (
              <Box sx={{ minWidth: 0, textAlign: "left" }}>
                <Typography
                  sx={{
                    fontSize: "0.75rem",
                    fontWeight: 600,
                    color: "text.primary",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {usuario?.nombre ?? "Operador"}
                </Typography>
                <Typography
                  sx={{
                    fontSize: "0.6875rem",
                    color: "text.secondary",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {usuario?.email ?? "sin correo"}
                </Typography>
              </Box>
            )}
          </Box>

          {!colapsado && (
            <Tooltip title="Cerrar sesión">
              <IconButton size="small" onClick={onCerrarSesion} aria-label="Cerrar sesión">
                <LogoutRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        <Menu anchorEl={menuUsuario} open={Boolean(menuUsuario)} onClose={cerrarMenuUsuario}>
          <MenuItem disabled sx={{ opacity: "1 !important", flexDirection: "column", alignItems: "flex-start" }}>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 600, color: "text.primary" }}>
              {usuario?.nombre ?? "Operador"}
            </Typography>
            <Typography sx={{ fontSize: "0.6875rem", color: "text.secondary" }}>
              {usuario?.email ?? "sin correo"}
            </Typography>
          </MenuItem>
          <Divider sx={{ my: 0.5 }} />
          <MenuItem
            onClick={() => {
              cerrarMenuUsuario();
              onCerrarSesion();
            }}
          >
            <LogoutRoundedIcon sx={{ fontSize: 16 }} />
            Cerrar sesión
          </MenuItem>
        </Menu>
      </Box>

      <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {children}
      </Box>
    </Box>
  );
}

/**
 * Vista provisional para las secciones que llegan en fases posteriores.
 * Mantiene el mismo lenguaje visual para no introducir ruido.
 */
export function VistaPlaceholder({ Icono, titulo, descripcion, children }) {
  return (
    <Box sx={{ flex: 1, overflowY: "auto", px: 3, py: 6 }}>
      <Box sx={{ maxWidth: 620, mx: "auto" }}>
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: "10px",
            border: 1,
            borderColor: "divider",
            display: "grid",
            placeItems: "center",
            color: "text.secondary",
            mb: 2,
          }}
        >
          {Icono ? <Icono sx={{ fontSize: 19 }} /> : null}
        </Box>
        <Typography variant="h2" sx={{ mb: 0.75 }}>
          {titulo}
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", maxWidth: 520 }}>
          {descripcion}
        </Typography>
        {children}
      </Box>
    </Box>
  );
}
