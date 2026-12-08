import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";
import KeyRoundedIcon from "@mui/icons-material/KeyRounded";

import { useAuth } from "../../auth/context/AuthContext";
import {
  cambiarEstadoToken,
  crearTokenApi,
  listarLogsApi,
  listarOpcionesSistemas,
  listarTokensApi,
  obtenerDocumentacionApi,
  resumenLogsApi,
} from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  Aviso,
  DataTable,
  EmptyState,
  FormDialog,
  PageHeader,
  PaginationBar,
  Panel,
  SearchField,
  SelectBuscable,
  StatCard,
  StatusPill,
  TagChip,
  fechaHora,
} from "../ui/kit";

/* ---------------------------------- Rutas ---------------------------------- */

const RUTAS = {
  documentacion: "/external-api/documentacion",
  tokens: "/external-api/tokens",
  logs: "/external-api/logs",
};

const normalizarRol = (rol) => String(rol || "").trim().toLowerCase();

const ROLES_GESTOR = ["admin", "administrador", "supervisor"];

const valorTexto = (valor) => (valor === null || valor === undefined || valor === "" ? "—" : valor);

const mensajeDeError = (error, porDefecto) => {
  const errores = error?.response?.data?.errors;

  if (errores && typeof errores === "object") {
    const primero = Object.values(errores).flat()[0];

    if (primero) return String(primero);
  }

  return error?.response?.data?.message ?? error?.message ?? porDefecto;
};

const filtrarVacios = (objeto) =>
  Object.fromEntries(
    Object.entries(objeto).filter(([, valor]) => valor !== "" && valor !== null && valor !== undefined),
  );

async function copiarAlPortapapeles(texto) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(texto);
    return;
  }

  const area = document.createElement("textarea");
  area.value = texto;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  document.execCommand("copy");
  document.body.removeChild(area);
}

/* ------------------------------- Documentación ------------------------------ */

function DatoCredencial({ etiqueta, valor, mono = false }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="overline" sx={{ color: "text.disabled", lineHeight: 1.6 }}>
        {etiqueta}
      </Typography>
      <Typography
        sx={(theme) => ({
          ...(mono ? theme.typography.mono : theme.typography.body2),
          color: "text.primary",
          wordBreak: "break-word",
        })}
      >
        {valorTexto(valor)}
      </Typography>
    </Box>
  );
}

function DocumentacionPanel({ esGestor }) {
  const { datos, cargando, error, recargar } = useAsyncData(() => obtenerDocumentacionApi(), []);
  const [aviso, setAviso] = useState(null);
  const [copiando, setCopiando] = useState(false);

  const markdown = datos?.markdown ?? "";
  const token = datos?.token ?? null;

  const metricas = useMemo(() => {
    if (!markdown) return { lineas: 0, caracteres: 0 };

    return {
      lineas: markdown.split("\n").length,
      caracteres: markdown.length,
    };
  }, [markdown]);

  const copiar = async () => {
    if (!markdown) return;

    setCopiando(true);
    setAviso(null);

    try {
      await copiarAlPortapapeles(markdown);
      setAviso({ tono: "baja", texto: "Documentación copiada. Ya puedes pegarla en tu agente de IA." });
    } catch {
      setAviso({ tono: "urgente", texto: "No se pudo copiar automáticamente. Selecciona el texto y cópialo." });
    } finally {
      setCopiando(false);
    }
  };

  const descargar = () => {
    if (!markdown) return;

    const nombre = datos?.filename ?? "api-externa.md";
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = nombre;
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  };

  if (cargando && !datos) {
    return (
      <Panel>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, py: 4, justifyContent: "center" }}>
          <CircularProgress size={20} />
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            Generando documentación con tus credenciales…
          </Typography>
        </Box>
      </Panel>
    );
  }

  if (error) {
    return (
      <Panel>
        <Aviso>{error}</Aviso>
        <Box sx={{ mt: 1.5 }}>
          <Button size="small" variant="outlined" onClick={recargar}>
            Reintentar
          </Button>
        </Box>
      </Panel>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Panel>
        <Box
          sx={{
            display: "flex",
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            gap: 2,
            flexDirection: { xs: "column", md: "row" },
            mb: 2,
          }}
        >
          <Box>
            <Typography variant="h5">Credenciales de esta sesión</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              El documento se genera con tu usuario, tu rol y tu token. Compártelo solo con el sistema o agente que
              vaya a consumir la API.
            </Typography>
          </Box>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Chip
              size="small"
              label={esGestor ? "Alcance: empresa" : "Alcance: agente"}
              color={esGestor ? "primary" : "default"}
              variant="outlined"
            />
            <Button
              size="small"
              variant="outlined"
              startIcon={<RefreshRoundedIcon sx={{ fontSize: 16 }} />}
              onClick={recargar}
              disabled={cargando}
            >
              Actualizar
            </Button>
          </Box>
        </Box>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))" },
            gap: 1.75,
          }}
        >
          <DatoCredencial etiqueta="Empresa" valor={datos?.company_name} />
          <DatoCredencial etiqueta="Sistema" valor={token?.system_name} />
          <DatoCredencial etiqueta="Token" valor={token?.name} />
          <DatoCredencial etiqueta="Prefijo" valor={token?.prefix} mono />
          <DatoCredencial
            etiqueta="Estado"
            valor={token ? (token.active ? "Activo" : "Inactivo o expirado") : "Sin token"}
          />
          <DatoCredencial
            etiqueta="Último uso"
            valor={token?.last_used_at ? fechaHora(token.last_used_at) : "Nunca"}
          />
          <DatoCredencial etiqueta="URL base" valor={datos?.api_base} mono />
        </Box>

        {!token && (
          <Box sx={{ mt: 2 }}>
            <Aviso tono="alta">
              Todavía no tienes un token personal. Ve a la pestaña Tokens y genera uno para poder consumir la API.
            </Aviso>
          </Box>
        )}

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Button
            size="small"
            variant="contained"
            startIcon={<ContentCopyRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={copiar}
            disabled={!markdown || copiando}
          >
            {copiando ? "Copiando…" : "Copiar documentación"}
          </Button>

          <Button
            size="small"
            variant="outlined"
            startIcon={<DownloadRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={descargar}
            disabled={!markdown}
          >
            Descargar .md
          </Button>

          <Typography variant="caption" sx={{ color: "text.disabled" }}>
            {metricas.lineas} líneas · {metricas.caracteres} caracteres
          </Typography>
        </Box>

        {aviso && (
          <Box sx={{ mt: 1.5 }}>
            <Aviso tono={aviso.tono}>{aviso.texto}</Aviso>
          </Box>
        )}
      </Panel>

      <Panel>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
          <KeyRoundedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
          <Typography variant="h5">Documentación para el agente de IA</Typography>
        </Box>

        <Typography variant="body2" sx={{ color: "text.secondary", mb: 1.5 }}>
          Copia el bloque completo y pégalo en tu agente. Incluye autenticación, alcance por rol, endpoints,
          ejemplos y reglas de negocio. El valor del token no se incluye: se muestra una sola vez al generarlo.
        </Typography>

        {markdown ? (
          <Box
            component="pre"
            sx={(theme) => ({
              ...theme.typography.mono,
              fontSize: "0.78rem",
              lineHeight: 1.65,
              m: 0,
              p: 2,
              maxHeight: "58vh",
              overflow: "auto",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              backgroundColor: "action.hover",
              borderRadius: 1.5,
              border: `1px solid ${theme.palette.divider}`,
              color: "text.primary",
            })}
          >
            {markdown}
          </Box>
        ) : (
          <EmptyState titulo="Sin documentación" descripcion="No fue posible generar el documento para tu usuario." />
        )}
      </Panel>
    </Box>
  );
}

/* ---------------------------------- Tokens ---------------------------------- */

function DialogoNuevoToken({ onCerrar, onCreado, esGestor }) {
  const { datos: sistemas, cargando: cargandoSistemas } = useAsyncData(() => listarOpcionesSistemas(), []);

  const [formulario, setFormulario] = useState({ system_id: "", name: "", expires_at: "", personal: !esGestor });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [tokenGenerado, setTokenGenerado] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const opciones = Array.isArray(sistemas) ? sistemas : [];

  const cambiar = (evento) => {
    const { name, value } = evento.target;

    setFormulario((previo) => ({ ...previo, [name]: value }));
    setError(null);
  };

  const crear = async () => {
    if (!formulario.system_id || !formulario.name.trim()) {
      setError("Selecciona un sistema y escribe un nombre para el token.");
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const respuesta = await crearTokenApi({
        system_id: formulario.system_id,
        name: formulario.name.trim(),
        personal: esGestor ? Boolean(formulario.personal) : true,
        ...(formulario.expires_at ? { expires_at: formulario.expires_at } : {}),
      });

      const token = respuesta?.plain_token ?? respuesta?.data?.plain_token ?? null;

      if (!token) {
        setError("El token se creó, pero la respuesta no incluyó el valor completo.");
      }

      setTokenGenerado(token);
      onCreado?.();
    } catch (fallo) {
      setError(mensajeDeError(fallo, "No fue posible generar el token."));
    } finally {
      setGuardando(false);
    }
  };

  const copiar = async () => {
    if (!tokenGenerado) return;

    try {
      await copiarAlPortapapeles(tokenGenerado);
      setCopiado(true);
    } catch {
      setError("No se pudo copiar automáticamente. Copia el token manualmente.");
    }
  };

  return (
    <FormDialog
      abierto
      titulo={tokenGenerado ? "Token generado" : "Nuevo token"}
      descripcion={
        tokenGenerado
          ? "Guarda el token ahora: no volverá a mostrarse completo."
          : esGestor
            ? "Token de integración (sistema) o token personal con alcance de tablero."
            : "Se generará un token personal: verás solo tus tickets y los de tu grupo."
      }
      onCerrar={onCerrar}
      onGuardar={tokenGenerado ? onCerrar : crear}
      guardando={guardando}
      error={error}
      textoGuardar={tokenGenerado ? "Cerrar" : "Generar token"}
      ancho={520}
    >
      {!tokenGenerado && (
        <>
          <SelectBuscable
            etiqueta="Sistema"
            opciones={opciones.map((sistema) => ({
              id: sistema.id,
              nombre: sistema.nombre ?? sistema.name ?? `Sistema ${sistema.id}`,
            }))}
            valor={formulario.system_id}
            onChange={(valor) => setFormulario((previo) => ({ ...previo, system_id: valor }))}
            disabled={guardando || cargandoSistemas}
            helperText={cargandoSistemas ? "Cargando sistemas…" : undefined}
            placeholder="Buscar sistema…"
            sx={{ width: "100%" }}
          />

          <TextField
            fullWidth
            size="small"
            label="Nombre"
            name="name"
            value={formulario.name}
            onChange={cambiar}
            disabled={guardando}
            placeholder="Integración de producción"
            slotProps={{ htmlInput: { maxLength: 120 } }}
          />

          <TextField
            fullWidth
            type="date"
            size="small"
            label="Expiración"
            name="expires_at"
            value={formulario.expires_at}
            onChange={cambiar}
            disabled={guardando}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          {esGestor && (
            <TextField
              select
              fullWidth
              size="small"
              label="Tipo de token"
              value={formulario.personal ? "personal" : "sistema"}
              onChange={(evento) =>
                setFormulario((previo) => ({ ...previo, personal: evento.target.value === "personal" }))
              }
              disabled={guardando}
              helperText={
                formulario.personal
                  ? "Personal: replica tu tablero (recomendado para agentes de IA)."
                  : "Sistema: integración de cliente final, sin alcance de tablero."
              }
            >
              <MenuItem value="sistema">Sistema (cliente final)</MenuItem>
              <MenuItem value="personal">Personal (tablero)</MenuItem>
            </TextField>
          )}
        </>
      )}

      {tokenGenerado && (
        <Panel sx={{ backgroundColor: "action.hover" }}>
          <Typography variant="overline" sx={{ color: "text.disabled" }}>
            Token
          </Typography>
          <Typography
            sx={(theme) => ({
              ...theme.typography.mono,
              color: "text.primary",
              wordBreak: "break-all",
              mb: 1.5,
            })}
          >
            {tokenGenerado}
          </Typography>

          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Button
              size="small"
              variant="contained"
              startIcon={<ContentCopyRoundedIcon sx={{ fontSize: 16 }} />}
              onClick={copiar}
            >
              Copiar
            </Button>
            {copiado && <Aviso tono="baja">Copiado al portapapeles.</Aviso>}
          </Box>

          <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 1 }}>
            No se volverá a mostrar. Si lo pierdes, genera uno nuevo y desactiva este.
          </Typography>
        </Panel>
      )}
    </FormDialog>
  );
}

function TokensPanel({ esGestor }) {
  const theme = useTheme();
  const [pagina, setPagina] = useState(1);
  const [busqueda, setBusqueda] = useState("");
  const [q, setQ] = useState("");
  const [dialogo, setDialogo] = useState(false);
  const [enProceso, setEnProceso] = useState(null);
  const [aviso, setAviso] = useState(null);

  const { datos, cargando, error, recargar } = useAsyncData(
    () => listarTokensApi(filtrarVacios({ page: pagina, per_page: 20, q })),
    [pagina, q],
  );

  const filas = Array.isArray(datos?.filas) ? datos.filas : [];
  const paginacion = datos?.paginacion ?? null;
  const total = Number(paginacion?.total ?? 0);
  const porPagina = Number(paginacion?.per_page ?? 20);
  const paginaActual = Number(paginacion?.current_page ?? pagina);

  const alternar = async (fila) => {
    const activo = fila.active === true;

    setEnProceso(fila.id);
    setAviso(null);

    try {
      await cambiarEstadoToken(fila.id, !activo);
      recargar();
    } catch (fallo) {
      setAviso({
        texto: mensajeDeError(fallo, "No fue posible cambiar el estado del token."),
      });
    } finally {
      setEnProceso(null);
    }
  };

  const columnas = [
    {
      clave: "name",
      etiqueta: "Nombre",
      render: (fila) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500 }}>{valorTexto(fila.name)}</Typography>
          {fila.token_prefix && (
            <Typography variant="caption" sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
              {fila.token_prefix}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      clave: "scope",
      etiqueta: "Tipo",
      ancho: 110,
      render: (fila) => (
        <TagChip
          nombre={fila.user_id || fila.scope === "personal" ? "Personal" : "Sistema"}
          color={fila.user_id || fila.scope === "personal" ? theme.palette.primary.main : undefined}
        />
      ),
    },
    ...(esGestor
      ? [
          {
            clave: "owner_name",
            etiqueta: "Propietario",
            ancho: 160,
            render: (fila) => (
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {fila.owner_name ?? "Integración de sistema"}
              </Typography>
            ),
          },
        ]
      : []),
    {
      clave: "system_name",
      etiqueta: "Sistema",
      ancho: 160,
      render: (fila) => (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {valorTexto(fila.system_name ?? fila.system?.nombre)}
        </Typography>
      ),
    },
    {
      clave: "active",
      etiqueta: "Estado",
      ancho: 104,
      render: (fila) => {
        if (fila.active === true) {
          return <StatusPill nombre="Activo" color={theme.palette.priority.baja.main} compacto />;
        }

        if (fila.active === false) {
          return <StatusPill nombre="Inactivo" color={theme.palette.text.disabled} compacto />;
        }

        return (
          <Typography variant="caption" sx={{ color: "text.disabled" }}>
            —
          </Typography>
        );
      },
    },
    {
      clave: "last_used_at",
      etiqueta: "Último uso",
      ancho: 130,
      render: (fila) => (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {fechaHora(fila.last_used_at)}
        </Typography>
      ),
    },
    {
      clave: "expires_at",
      etiqueta: "Expiración",
      ancho: 130,
      render: (fila) => (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {fechaHora(fila.expires_at)}
        </Typography>
      ),
    },
    {
      clave: "acciones",
      etiqueta: "",
      ancho: 130,
      alinear: "right",
      render: (fila) => (
        <Button
          size="small"
          variant="outlined"
          disabled={enProceso === fila.id || typeof fila.active !== "boolean"}
          onClick={() => alternar(fila)}
        >
          {enProceso === fila.id ? "Guardando…" : fila.active ? "Desactivar" : "Activar"}
        </Button>
      ),
    },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Panel sx={{ p: 1.75 }}>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {esGestor
            ? "Como administrador puedes generar tokens de sistema (integración de cliente final) o tokens personales con el alcance de tu tablero."
            : "Tu token es personal: la API te devolverá solo tus tickets y los de tus grupos de soporte."}
        </Typography>
      </Panel>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
        <SearchField
          valor={busqueda}
          onChange={setBusqueda}
          placeholder="Buscar nombre, sistema o prefijo"
          ancho={300}
        />
        <Button
          size="small"
          variant="outlined"
          onClick={() => {
            setPagina(1);
            setQ(busqueda.trim());
          }}
        >
          Buscar
        </Button>
        {(busqueda || q) && (
          <Button
            size="small"
            variant="text"
            onClick={() => {
              setBusqueda("");
              setQ("");
              setPagina(1);
            }}
          >
            Limpiar
          </Button>
        )}

        <Box sx={{ flex: 1 }} />

        <Button
          size="small"
          variant="outlined"
          startIcon={<RefreshRoundedIcon sx={{ fontSize: 16 }} />}
          onClick={recargar}
          disabled={cargando}
        >
          Actualizar
        </Button>
        <Button size="small" variant="contained" onClick={() => setDialogo(true)}>
          Nuevo token
        </Button>
      </Box>

      {aviso && (
        <Panel sx={{ p: 1.5 }}>
          <Aviso>{aviso.texto}</Aviso>
        </Panel>
      )}

      {error && (
        <Panel sx={{ p: 1.5 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      <Panel sinPadding>
        <DataTable
          columnas={columnas}
          filas={filas}
          cargando={cargando && filas.length === 0}
          vacio={q ? "Ningún token coincide con la búsqueda" : "Todavía no hay tokens"}
          descripcionVacio={
            q ? "Ajusta la búsqueda o límpiala." : "Genera el primer token para integrar un sistema o agente."
          }
          footer={
            !cargando && filas.length > 0 ? (
              <PaginationBar
                pagina={paginaActual}
                porPagina={porPagina}
                total={total}
                onCambiar={setPagina}
              />
            ) : null
          }
        />
      </Panel>

      {dialogo && <DialogoNuevoToken esGestor={esGestor} onCerrar={() => setDialogo(false)} onCreado={recargar} />}
    </Box>
  );
}

/* ----------------------------------- Logs ---------------------------------- */

function LogsPanel() {
  const theme = useTheme();
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const { datos, cargando, error, recargar } = useAsyncData(
    () =>
      listarLogsApi(
        filtrarVacios({ page: pagina, per_page: 20, status: estado, date_from: desde, date_to: hasta }),
      ),
    [pagina, estado, desde, hasta],
  );

  const resumen = useAsyncData(
    () => resumenLogsApi(filtrarVacios({ date_from: desde, date_to: hasta })),
    [desde, hasta],
    null,
  );

  const filas = Array.isArray(datos?.filas) ? datos.filas : [];
  const paginacion = datos?.paginacion ?? null;
  const total = Number(paginacion?.total ?? 0);
  const porPagina = Number(paginacion?.per_page ?? 20);
  const paginaActual = Number(paginacion?.current_page ?? pagina);

  const metricas = resumen.datos ?? null;

  const mostrarMetrica = (valor) =>
    valor === null || valor === undefined || resumen.cargando ? "—" : valor;

  const colorEstado = (codigo) => {
    const numero = Number(codigo);

    if (codigo === null || codigo === undefined || codigo === "") return theme.palette.text.disabled;
    if (numero >= 200 && numero < 300) return theme.palette.priority.baja.main;
    if (numero === 429) return theme.palette.priority.alta.main;
    if (numero >= 400) return theme.palette.priority.urgente.main;

    return theme.palette.text.secondary;
  };

  const tieneDuracion = filas.some((fila) => fila.duration_ms !== null && fila.duration_ms !== undefined);

  const columnas = [
    {
      clave: "created_at",
      etiqueta: "Fecha",
      ancho: 136,
      render: (fila) => (
        <Typography variant="caption" sx={{ color: "text.secondary", whiteSpace: "nowrap" }}>
          {fechaHora(fila.created_at)}
        </Typography>
      ),
    },
    {
      clave: "endpoint",
      etiqueta: "Petición",
      render: (fila) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
          <TagChip nombre={fila.method ?? "—"} />
          <Typography
            sx={(theme) => ({
              ...theme.typography.mono,
              color: "text.primary",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            })}
          >
            {valorTexto(fila.endpoint)}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "status_code",
      etiqueta: "Estado",
      ancho: 92,
      render: (fila) =>
        fila.status_code === null || fila.status_code === undefined ? (
          <Typography variant="caption" sx={{ color: "text.disabled" }}>
            —
          </Typography>
        ) : (
          <StatusPill nombre={String(fila.status_code)} color={colorEstado(fila.status_code)} compacto />
        ),
    },
    {
      clave: "token_name",
      etiqueta: "Token / Sistema",
      ancho: 190,
      render: (fila) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ color: "text.primary" }}>
            {valorTexto(fila.token_name)}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {valorTexto(fila.system_name)}
          </Typography>
        </Box>
      ),
    },
  ];

  if (tieneDuracion) {
    columnas.push({
      clave: "duration_ms",
      etiqueta: "Duración",
      ancho: 92,
      alinear: "right",
      render: (fila) => (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {fila.duration_ms === null || fila.duration_ms === undefined ? "—" : `${fila.duration_ms} ms`}
        </Typography>
      ),
    });
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 1.5,
        }}
      >
        <StatCard etiqueta="Solicitudes" valor={mostrarMetrica(metricas?.total)} detalle="en el rango" />
        <StatCard etiqueta="Correctas" valor={mostrarMetrica(metricas?.success)} detalle="2xx" tono="baja" />
        <StatCard etiqueta="Errores 4xx" valor={mostrarMetrica(metricas?.errors_4xx)} detalle="cliente" tono="alta" />
        <StatCard
          etiqueta="Errores 5xx"
          valor={mostrarMetrica(metricas?.errors_5xx)}
          detalle="servidor"
          tono="urgente"
        />
        <StatCard etiqueta="Rate limit" valor={mostrarMetrica(metricas?.rate_limited)} detalle="429" />
      </Box>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
        <TextField
          select
          size="small"
          label="Estado"
          value={estado}
          onChange={(evento) => {
            setEstado(evento.target.value);
            setPagina(1);
          }}
          sx={{ width: 140 }}
        >
          <MenuItem value="">Todos</MenuItem>
          <MenuItem value="success">Éxito</MenuItem>
          <MenuItem value="error">Error</MenuItem>
        </TextField>

        <TextField
          label="Desde"
          type="date"
          size="small"
          value={desde}
          onChange={(evento) => {
            setDesde(evento.target.value);
            setPagina(1);
          }}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 150 }}
        />

        <TextField
          label="Hasta"
          type="date"
          size="small"
          value={hasta}
          onChange={(evento) => {
            setHasta(evento.target.value);
            setPagina(1);
          }}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 150 }}
        />

        {(estado || desde || hasta) && (
          <Button
            size="small"
            variant="text"
            onClick={() => {
              setEstado("");
              setDesde("");
              setHasta("");
              setPagina(1);
            }}
          >
            Limpiar filtros
          </Button>
        )}

        <Box sx={{ flex: 1 }} />

        <Button
          size="small"
          variant="outlined"
          startIcon={<RefreshRoundedIcon sx={{ fontSize: 16 }} />}
          onClick={() => {
            recargar();
            resumen.recargar();
          }}
          disabled={cargando}
        >
          Actualizar
        </Button>
      </Box>

      {(error || resumen.error) && (
        <Panel sx={{ p: 1.5 }}>
          <Aviso>{error ?? resumen.error}</Aviso>
        </Panel>
      )}

      <Panel sinPadding>
        <DataTable
          columnas={columnas}
          filas={filas}
          cargando={cargando && filas.length === 0}
          vacio="Sin registros"
          descripcionVacio="No hay consumos de la API externa con estos filtros."
          footer={
            !cargando && filas.length > 0 ? (
              <PaginationBar
                pagina={paginaActual}
                porPagina={porPagina}
                total={total}
                onCambiar={setPagina}
              />
            ) : null
          }
        />
      </Panel>
    </Box>
  );
}

/* ---------------------------------- Página --------------------------------- */

/**
 * API externa: documentación por rol, credenciales y bitácora.
 * Un agente ve la documentación y sus propios tokens; el administrador
 * y el supervisor además ven logs y todos los tokens de la empresa.
 */
export default function ApiExternaPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const rol = normalizarRol(user?.company_role || user?.role);
  const esGestor = ROLES_GESTOR.includes(rol);

  const vista = pathname.includes("/tokens") ? "tokens" : pathname.includes("/logs") ? "logs" : "documentacion";

  const descripcion =
    vista === "tokens"
      ? "Tokens personales y de sistema que consumen la API."
      : vista === "logs"
        ? "Consumos registrados de la API externa."
        : "Documentación en Markdown, adaptada a tu rol y a tus credenciales.";

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader titulo="API externa" descripcion={descripcion} />

      <Tabs
        value={vista}
        onChange={(_, valor) => navigate(RUTAS[valor])}
        sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}
      >
        <Tab value="documentacion" label="Documentación" />
        <Tab value="tokens" label="Tokens" />
        {esGestor && <Tab value="logs" label="Logs" />}
      </Tabs>

      {vista === "documentacion" && <DocumentacionPanel esGestor={esGestor} />}
      {vista === "tokens" && <TokensPanel esGestor={esGestor} />}
      {vista === "logs" && (esGestor ? <LogsPanel /> : <DocumentacionPanel esGestor={esGestor} />)}
    </Box>
  );
}
