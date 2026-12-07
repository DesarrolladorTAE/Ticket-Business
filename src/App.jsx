import { useCallback, useEffect, useMemo, useState } from "react";
import { Route, Routes } from "react-router-dom";
import {
  Box,
  Button,
  CssBaseline,
  Divider,
  IconButton,
  InputAdornment,
  TextField,
  ThemeProvider,
  Typography,
} from "@mui/material";

import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import FormatListBulletedRoundedIcon from "@mui/icons-material/FormatListBulletedRounded";

import AppRouter from "./routes/AppRouter";
import PageMetadata from "./components/PageMetadata";
import ScrumKanbanBoard from "./components/ScrumKanbanBoard";
import OperationLayout, { VistaPlaceholder } from "./layouts/OperationLayout";
import { createAppTheme } from "./theme/theme";
import { API_ORIGIN } from "./config/api";
import { CONTRATO_AGENTES } from "./services/scrumService";

const CLAVE_TEMA = "panel-ticket:tema";
const CLAVE_SESION = "panel-ticket:sesion";

const CREDENCIALES_DEMO = {
  email: "ana.ruiz@thebusinessticket.com",
  password: "demo123",
};

const modoInicial = () => {
  const guardado = localStorage.getItem(CLAVE_TEMA);

  if (guardado === "light" || guardado === "dark") return guardado;

  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

const sesionInicial = () => {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE_SESION));

    return guardada?.email ? guardada : null;
  } catch {
    return null;
  }
};

const nombreDesdeCorreo = (correo) =>
  String(correo)
    .split("@")[0]
    .split(/[._-]/)
    .filter(Boolean)
    .map((parte) => parte.charAt(0).toUpperCase() + parte.slice(1))
    .join(" ");

/* -------------------------------------------------------------------------- */
/* Login simulado                                                              */
/* -------------------------------------------------------------------------- */

function AccesoOperativo({ onEntrar }) {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(null);

  const enviar = (evento) => {
    evento.preventDefault();

    if (!/^\S+@\S+\.\S+$/.test(correo)) {
      setError("Escribe un correo corporativo válido.");
      return;
    }

    if (contrasena.length < 6) {
      setError("La contraseña necesita al menos 6 caracteres.");
      return;
    }

    setError(null);
    onEntrar({ id: 101, nombre: nombreDesdeCorreo(correo), email: correo });
  };

  const usarDemo = () => {
    setCorreo(CREDENCIALES_DEMO.email);
    setContrasena(CREDENCIALES_DEMO.password);
    setError(null);
  };

  const hostApi = (() => {
    try {
      return new URL(API_ORIGIN).host;
    } catch {
      return API_ORIGIN;
    }
  })();

  return (
    <Box
      sx={{
        minHeight: "100%",
        display: "grid",
        placeItems: "center",
        px: 2,
        py: 4,
        backgroundColor: "background.default",
      }}
    >
      <Box sx={{ width: "100%", maxWidth: 360 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 4 }}>
          <Box
            sx={{
              width: 26,
              height: 26,
              borderRadius: "7px",
              backgroundColor: "primary.main",
              color: "#FFFFFF",
              display: "grid",
              placeItems: "center",
              fontSize: "0.8125rem",
              fontWeight: 700,
            }}
          >
            p
          </Box>
          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600 }}>panel-ticket</Typography>
        </Box>

        <Typography variant="h2" component="h1" sx={{ mb: 0.5 }}>
          Iniciar sesión
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mb: 3 }}>
          Accede al espacio operativo para trabajar el Sprint activo del equipo.
        </Typography>

        <Box
          component="form"
          onSubmit={enviar}
          noValidate
          sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}
        >
          <TextField
            label="Correo corporativo"
            type="email"
            size="small"
            autoComplete="email"
            autoFocus
            value={correo}
            onChange={(evento) => setCorreo(evento.target.value)}
          />

          <TextField
            label="Contraseña"
            type={visible ? "text" : "password"}
            size="small"
            autoComplete="current-password"
            value={contrasena}
            onChange={(evento) => setContrasena(evento.target.value)}
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setVisible((previo) => !previo)}
                      aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
                      edge="end"
                    >
                      {visible ? (
                        <VisibilityOffRoundedIcon sx={{ fontSize: 17 }} />
                      ) : (
                        <VisibilityRoundedIcon sx={{ fontSize: 17 }} />
                      )}
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          {error && (
            <Typography variant="caption" sx={{ color: "priority.urgente.main" }}>
              {error}
            </Typography>
          )}

          <Button type="submit" variant="contained" sx={{ mt: 0.5, minHeight: 38 }}>
            Entrar
          </Button>

          <Button variant="text" size="small" onClick={usarDemo} sx={{ alignSelf: "flex-start", px: 0.5 }}>
            Usar credenciales de demostración
          </Button>
        </Box>

        <Divider sx={{ my: 3 }} />

        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
            <Box sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: "primary.main", flexShrink: 0 }} />
            <Typography
              variant="caption"
              sx={{ color: "text.secondary", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}
            >
              API en la nube: {hostApi}
            </Typography>
          </Box>
          <Typography
            component="a"
            href="/"
            variant="caption"
            sx={{ color: "text.secondary", textDecoration: "none", "&:hover": { color: "text.primary" } }}
          >
            Volver al sitio
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/* Vistas provisionales                                                       */
/* -------------------------------------------------------------------------- */

function VistaAgentes() {
  return (
    <VistaPlaceholder
      Icono={HubRoundedIcon}
      titulo="Agentes & Webhooks"
      descripcion="Aquí vivirá el monitor de consultas externas: tokens por empresa, últimas llamadas, latencia y entregas de webhook. El contrato de datos ya está definido y es el mismo que consume este tablero."
    >
      <Box
        sx={{
          mt: 3,
          border: 1,
          borderColor: "divider",
          borderRadius: "10px",
          backgroundColor: "surface.card",
          overflow: "hidden",
        }}
      >
        <Box sx={{ px: 2, py: 1.25, backgroundColor: "surface.column" }}>
          <Typography variant="overline" sx={{ color: "text.secondary" }}>
            Contrato v{CONTRATO_AGENTES.version}
          </Typography>
        </Box>

        {CONTRATO_AGENTES.endpoints.map((endpoint, indice) => (
          <Box
            key={endpoint.ruta}
            sx={{
              display: "flex",
              gap: 2,
              px: 2,
              py: 1.25,
              alignItems: "flex-start",
              borderTop: indice === 0 ? 0 : 1,
              borderColor: "divider",
            }}
          >
            <Typography
              sx={(theme) => ({
                ...theme.typography.mono,
                fontSize: "0.625rem",
                fontWeight: 600,
                color: "primary.main",
                minWidth: 34,
                pt: "1px",
              })}
            >
              {endpoint.metodo}
            </Typography>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                sx={(theme) => ({
                  ...theme.typography.mono,
                  fontSize: "0.6875rem",
                  color: "text.primary",
                  wordBreak: "break-word",
                })}
              >
                {endpoint.ruta}
              </Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {endpoint.descripcion}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </VistaPlaceholder>
  );
}

function VistaBacklog() {
  return (
    <VistaPlaceholder
      Icono={FormatListBulletedRoundedIcon}
      titulo="Backlog"
      descripcion="El backlog priorizado llega en la Fase 2: orden por valor, estimación previa al sprint y arrastre automático de lo no completado. Mientras tanto, el tablero ya opera con el Sprint 14 activo."
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Área operativa                                                             */
/* -------------------------------------------------------------------------- */

function AreaOperativa({ modo, onCambiarModo }) {
  const [sesion, setSesion] = useState(sesionInicial);
  const [vista, setVista] = useState("sprint");

  useEffect(() => {
    const sufijo = vista === "sprint" ? "Active Sprint" : vista === "backlog" ? "Backlog" : "Agentes";

    document.title = sesion ? `panel-ticket | ${sufijo}` : "panel-ticket | Acceso operativo";
  }, [sesion, vista]);

  const entrar = useCallback((usuario) => {
    localStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
    setSesion(usuario);
    setVista("sprint");
  }, []);

  const salir = useCallback(() => {
    localStorage.removeItem(CLAVE_SESION);
    setSesion(null);
  }, []);

  if (!sesion) return <AccesoOperativo onEntrar={entrar} />;

  return (
    <OperationLayout usuario={sesion} vista={vista} onNavegar={setVista} onCerrarSesion={salir}>
      {vista === "sprint" && (
        <ScrumKanbanBoard usuario={sesion} modo={modo} onCambiarModo={onCambiarModo} />
      )}
      {vista === "backlog" && <VistaBacklog />}
      {vista === "agentes" && <VistaAgentes />}
    </OperationLayout>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Punto de entrada.
 * - `/app/*` → nueva área operativa (tema propio, sesión, tablero Scrum).
 * - Resto    → aplicación heredada intacta (landing, auth y panel actual).
 */
export default function App() {
  const [modo, setModo] = useState(modoInicial);
  const tema = useMemo(() => createAppTheme(modo), [modo]);

  const alternarModo = useCallback(() => {
    setModo((previo) => (previo === "dark" ? "light" : "dark"));
  }, []);

  useEffect(() => {
    localStorage.setItem(CLAVE_TEMA, modo);

    if (document?.documentElement) {
      document.documentElement.style.colorScheme = modo;
    }
  }, [modo]);

  return (
    <Routes>
      <Route
        path="/app/*"
        element={
          <ThemeProvider theme={tema}>
            <CssBaseline />
            <AreaOperativa modo={modo} onCambiarModo={alternarModo} />
          </ThemeProvider>
        }
      />
      <Route
        path="*"
        element={
          <>
            <PageMetadata />
            <AppRouter />
          </>
        }
      />
    </Routes>
  );
}
