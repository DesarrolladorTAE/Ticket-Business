import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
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

import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import KeyboardDoubleArrowLeftRoundedIcon from "@mui/icons-material/KeyboardDoubleArrowLeftRounded";
import KeyboardDoubleArrowRightRoundedIcon from "@mui/icons-material/KeyboardDoubleArrowRightRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import AccountCircleRoundedIcon from "@mui/icons-material/AccountCircleRounded";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";

import { useAuth } from "../../auth/context/AuthContext";
import { normalizarRol, rolVisible, iniciales } from "../services/adapters";
import { GRUPOS_NAVEGACION, ITEMS, PERFIL_ITEM, puedeVer } from "./navigation";
import { useTema } from "./TemaOperativo";
import { tonoAvatar } from "../ui/kit";

const ANCHO_EXPANDIDO = 236;
const ANCHO_COLAPSADO = 64;
const CLAVE_COLAPSADO = "panel-ticket:nav-colapsado";

const colapsadoInicial = () => {
  const guardado = localStorage.getItem(CLAVE_COLAPSADO);

  if (guardado === "true" || guardado === "false") return guardado === "true";

  return window.innerWidth < 1500;
};

function ItemNav({ item, activo, colapsado, onNavegar }) {
  const { Icono, etiqueta, ruta } = item;

  const boton = (
    <Box
      component="button"
      type="button"
      onClick={() => onNavegar(ruta)}
      aria-current={activo ? "page" : undefined}
      aria-label={etiqueta}
      sx={(theme) => ({
        display: "flex",
        alignItems: "center",
        justifyContent: colapsado ? "center" : "flex-start",
        gap: 1.25,
        width: "100%",
        height: 34,
        px: colapsado ? 0 : 1,
        border: "none",
        borderRadius: "8px",
        background: "transparent",
        cursor: "pointer",
        color: activo ? theme.palette.primary.main : theme.palette.text.secondary,
        backgroundColor: activo ? theme.palette.action.selected : "transparent",
        transition: "background-color 120ms ease, color 120ms ease",
        "&:hover": {
          color: activo ? theme.palette.primary.main : theme.palette.text.primary,
          backgroundColor: activo ? theme.palette.action.selected : theme.palette.action.hover,
        },
      })}
    >
      <Icono sx={{ fontSize: 18, flexShrink: 0 }} />
      {!colapsado && (
        <Typography
          component="span"
          sx={{
            fontSize: "0.8125rem",
            fontWeight: activo ? 600 : 500,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {etiqueta}
        </Typography>
      )}
    </Box>
  );

  return colapsado ? (
    <Tooltip title={etiqueta} placement="right">
      {boton}
    </Tooltip>
  ) : (
    boton
  );
}

/**
 * Cascarón del área operativa: navegación de las secciones existentes,
 * cambio de empresa, tema y sesión. El contenido llega por `<Outlet />`.
 */
export default function OperationShell() {
  const { user, company, logout } = useAuth();
  const { modo, alternar } = useTema();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [colapsado, setColapsado] = useState(colapsadoInicial);
  const [menuUsuario, setMenuUsuario] = useState(null);

  const rol = normalizarRol(user?.company_role || user?.role);
  const roles = (Array.isArray(user?.roles) ? user.roles : []).map(normalizarRol);

  const grupos = GRUPOS_NAVEGACION.map((grupo) => ({
    ...grupo,
    items: grupo.items.filter((item) => puedeVer(item, { rol, roles })),
  })).filter((grupo) => grupo.items.length > 0);

  const verPerfil = puedeVer(PERFIL_ITEM, { rol, roles });
  const activo = (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`);
  const tono = tonoAvatar(user?.id);
  const etiquetaActual =
    [...ITEMS, PERFIL_ITEM].find((item) => activo(item.ruta))?.etiqueta ??
    (pathname.startsWith("/tickets/")
      ? "Ticket"
      : pathname.startsWith("/agents/")
        ? "Nuevo agente"
        : "panel-ticket");

  useEffect(() => {
    document.title = etiquetaActual ? `${etiquetaActual} · panel-ticket` : "panel-ticket";
  }, [etiquetaActual]);

  const alternarColapso = () => {
    setColapsado((previo) => {
      localStorage.setItem(CLAVE_COLAPSADO, String(!previo));

      return !previo;
    });
  };

  const irA = (ruta) => navigate(ruta);

  const cerrarSesion = async () => {
    setMenuUsuario(null);
    await logout();
    navigate("/login", { replace: true });
  };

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
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            height: 52,
            px: colapsado ? 0 : 1.75,
            justifyContent: colapsado ? "center" : "flex-start",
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

        <Box sx={{ flex: 1, overflowY: "auto", px: colapsado ? 1 : 1.25, pb: 1 }}>
          {grupos.map((grupo) => (
            <Box key={grupo.etiqueta} sx={{ mb: 1.25 }}>
              {!colapsado && (
                <Typography variant="overline" sx={{ color: "text.disabled", px: 1, display: "block", pt: 0.75, pb: 0.5 }}>
                  {grupo.etiqueta}
                </Typography>
              )}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
                {grupo.items.map((item) => (
                  <ItemNav
                    key={item.id}
                    item={item}
                    activo={activo(item.ruta)}
                    colapsado={colapsado}
                    onNavegar={irA}
                  />
                ))}
              </Box>
            </Box>
          ))}

          {verPerfil && (
            <Box sx={{ mt: 0.5 }}>
              <ItemNav
                item={PERFIL_ITEM}
                activo={activo(PERFIL_ITEM.ruta)}
                colapsado={colapsado}
                onNavegar={irA}
              />
            </Box>
          )}
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: colapsado ? "center" : "space-between",
            gap: 1,
            px: 1,
            py: 0.75,
          }}
        >
          <Tooltip title={modo === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"} placement="right">
            <IconButton size="small" onClick={alternar} aria-label="Cambiar tema">
              {modo === "dark" ? (
                <LightModeRoundedIcon sx={{ fontSize: 17 }} />
              ) : (
                <DarkModeRoundedIcon sx={{ fontSize: 17 }} />
              )}
            </IconButton>
          </Tooltip>

          {!colapsado && <Box sx={{ flex: 1 }} />}

          <Tooltip title={colapsado ? "Expandir navegación" : "Colapsar navegación"} placement="right">
            <IconButton
              size="small"
              onClick={alternarColapso}
              aria-label={colapsado ? "Expandir navegación" : "Colapsar navegación"}
            >
              {colapsado ? (
                <KeyboardDoubleArrowRightRoundedIcon sx={{ fontSize: 16 }} />
              ) : (
                <KeyboardDoubleArrowLeftRoundedIcon sx={{ fontSize: 16 }} />
              )}
            </IconButton>
          </Tooltip>
        </Box>

        <Divider />

        <Box sx={{ p: 1, display: "flex", flexDirection: "column", gap: 0.5 }}>
          {!colapsado && (
            <Box
              component="button"
              type="button"
              onClick={() => irA("/seleccionar-empresa")}
              sx={(theme) => ({
                display: "flex",
                alignItems: "center",
                gap: 0.75,
                width: "100%",
                border: "none",
                background: "transparent",
                borderRadius: "8px",
                px: 0.75,
                py: 0.5,
                cursor: "pointer",
                textAlign: "left",
                "&:hover": { backgroundColor: theme.palette.action.hover },
              })}
            >
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography
                  sx={{
                    fontSize: "0.6875rem",
                    fontWeight: 600,
                    color: "text.secondary",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {company?.nombre ?? "Empresa actual"}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.disabled" }}>
                  {rolVisible(user)}
                </Typography>
              </Box>
              <SwapHorizRoundedIcon sx={{ fontSize: 14, color: "text.disabled" }} />
            </Box>
          )}

          <Box
            component="button"
            type="button"
            onClick={(evento) => setMenuUsuario(evento.currentTarget)}
            aria-label="Menú de usuario"
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              width: "100%",
              border: "none",
              background: "transparent",
              borderRadius: "8px",
              p: 0.5,
              cursor: "pointer",
              justifyContent: colapsado ? "center" : "flex-start",
            }}
          >
            <Avatar
              sx={(theme) => ({
                width: 26,
                height: 26,
                fontSize: "0.625rem",
                backgroundColor: theme.palette.soft[tono].bg,
                color: theme.palette.soft[tono].fg,
              })}
            >
              {iniciales(user?.name, user?.apellido_paterno)}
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
                  {[user?.name, user?.apellido_paterno].filter(Boolean).join(" ") || "Usuario"}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "text.secondary", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
                >
                  {user?.email}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>

        <Menu anchorEl={menuUsuario} open={Boolean(menuUsuario)} onClose={() => setMenuUsuario(null)}>
          <MenuItem disabled sx={{ opacity: "1 !important", flexDirection: "column", alignItems: "flex-start" }}>
            <Typography sx={{ fontSize: "0.75rem", fontWeight: 600, color: "text.primary" }}>
              {[user?.name, user?.apellido_paterno].filter(Boolean).join(" ") || "Usuario"}
            </Typography>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              {user?.email}
            </Typography>
          </MenuItem>
          <Divider sx={{ my: 0.5 }} />
          {verPerfil && (
            <MenuItem
              onClick={() => {
                setMenuUsuario(null);
                irA("/mi-perfil");
              }}
            >
              <AccountCircleRoundedIcon sx={{ fontSize: 16 }} />
              Mi perfil
            </MenuItem>
          )}
          <MenuItem onClick={cerrarSesion}>
            <LogoutRoundedIcon sx={{ fontSize: 16 }} />
            Cerrar sesión
          </MenuItem>
        </Menu>
      </Box>

      <Box component="main" sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <Outlet />
      </Box>
    </Box>
  );
}
