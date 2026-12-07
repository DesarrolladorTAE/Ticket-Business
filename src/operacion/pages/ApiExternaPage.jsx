import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Divider,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import {
  cambiarEstadoToken,
  crearTokenApi,
  listarLogsApi,
  listarOpcionesSistemas,
  listarTokensApi,
  resumenLogsApi,
} from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  Aviso,
  DataTable,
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

const RUTAS = {
  resumen: "/external-api",
  tokens: "/external-api/tokens",
  logs: "/external-api/logs",
};

const ENDPOINTS = [
  {
    metodo: "POST",
    ruta: "/api/external/tickets",
    descripcion: "Registra un ticket nuevo enviado por un sistema externo.",
  },
  {
    metodo: "GET",
    ruta: "/api/external/tickets/{folio}",
    descripcion: "Consulta el detalle y estado de un ticket por su folio.",
  },
  {
    metodo: "POST",
    ruta: "/api/external/tickets/{folio}/comments",
    descripcion: "Agrega un comentario a un ticket existente.",
  },
  {
    metodo: "GET",
    ruta: "/api/external/sections",
    descripcion: "Devuelve las secciones disponibles para clasificar tickets.",
  },
  {
    metodo: "GET",
    ruta: "/api/external/customers/{externalCustomerId}/tickets",
    descripcion: "Lista los tickets asociados a un cliente externo.",
  },
];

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

/* --------------------------------- Resumen --------------------------------- */

function PanelEndpoints() {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Panel>
        <Typography variant="h5" sx={{ mb: 0.5 }}>
          Autenticación
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Todas las solicitudes requieren el encabezado{" "}
          <Box
            component="code"
            sx={(theme) => ({ ...theme.typography.mono, color: "text.primary" })}
          >
            Authorization: Bearer &lt;token&gt;
          </Box>
          . Los tokens se generan y revocan desde la pestaña Tokens; el valor completo solo se
          muestra una vez al crearlo.
        </Typography>
      </Panel>

      <Panel sinPadding>
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="h5">Endpoints disponibles</Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Rutas relativas al dominio de la API. Las respuestas usan JSON.
          </Typography>
        </Box>

        <Divider />

        {ENDPOINTS.map((endpoint, indice) => (
          <Box key={`${endpoint.metodo}-${endpoint.ruta}`}>
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "74px minmax(0, 1.4fr) minmax(0, 1fr)" },
                gap: { xs: 0.75, sm: 2 },
                alignItems: "start",
                px: 2,
                py: 1.5,
              }}
            >
              <TagChip nombre={endpoint.metodo} />
              <Typography
                sx={(theme) => ({
                  ...theme.typography.mono,
                  color: "text.primary",
                  wordBreak: "break-word",
                })}
              >
                {endpoint.ruta}
              </Typography>
              <Typography variant="body2" sx={{ color: "text.secondary" }}>
                {endpoint.descripcion}
              </Typography>
            </Box>

            {indice < ENDPOINTS.length - 1 && <Divider />}
          </Box>
        ))}
      </Panel>

      <Panel>
        <Typography variant="h5" sx={{ mb: 1 }}>
          Alcance
        </Typography>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
          <Typography variant="body2" sx={{ color: "text.secondary" }}>
            La API externa permite crear tickets, consultarlos, comentarlos y listar secciones y
            tickets por cliente. No expone operaciones de administración internas.
          </Typography>
          <Typography variant="caption" sx={{ color: "text.disabled" }}>
            Esta pantalla es únicamente informativa; las pruebas se realizan desde el sistema
            consumidor.
          </Typography>
        </Box>
      </Panel>
    </Box>
  );
}

/* ---------------------------------- Tokens ---------------------------------- */

function DialogoNuevoToken({ onCerrar, onCreado }) {
  const { datos: sistemas, cargando: cargandoSistemas } = useAsyncData(
    () => listarOpcionesSistemas(),
    [],
  );

  const [formulario, setFormulario] = useState({ system_id: "", name: "", expires_at: "" });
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
      if (!navigator.clipboard?.writeText) {
        throw new Error("Portapapeles no disponible.");
      }

      await navigator.clipboard.writeText(tokenGenerado);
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
          : "El valor completo se mostrará una sola vez al crearlo."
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

function TokensPanel() {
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
          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500 }}>
            {valorTexto(fila.name)}
          </Typography>
          {fila.token_prefix && (
            <Typography variant="caption" sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
              {fila.token_prefix}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      clave: "system_name",
      etiqueta: "Sistema",
      ancho: 170,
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

        return <Typography variant="caption" sx={{ color: "text.disabled" }}>—</Typography>;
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
            q ? "Ajusta la búsqueda o límpiala." : "Genera el primer token para integrar un sistema."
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

      {dialogo && (
        <DialogoNuevoToken
          onCerrar={() => setDialogo(false)}
          onCreado={recargar}
        />
      )}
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
    () => listarLogsApi(filtrarVacios({ page: pagina, per_page: 20, status: estado, date_from: desde, date_to: hasta })),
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
          <StatusPill
            nombre={String(fila.status_code)}
            color={colorEstado(fila.status_code)}
            compacto
          />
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
          {fila.duration_ms === null || fila.duration_ms === undefined
            ? "—"
            : `${fila.duration_ms} ms`}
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
        <StatCard etiqueta="Errores 5xx" valor={mostrarMetrica(metricas?.errors_5xx)} detalle="servidor" tono="urgente" />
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

/** Consola de la API externa: resumen, tokens y logs en una sola ruta con tabs. */
export default function ApiExternaPage() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const vista = pathname.includes("/tokens")
    ? "tokens"
    : pathname.includes("/logs")
      ? "logs"
      : "resumen";

  const descripcion =
    vista === "tokens"
      ? "Tokens Bearer con los que los sistemas externos consumen la API."
      : vista === "logs"
        ? "Consumos registrados de la API externa."
        : "Documentación y alcance de la API para sistemas externos.";

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader titulo="API externa" descripcion={descripcion} />

      <Tabs
        value={vista}
        onChange={(_, valor) => navigate(RUTAS[valor])}
        sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}
      >
        <Tab value="resumen" label="Resumen" />
        <Tab value="tokens" label="Tokens" />
        <Tab value="logs" label="Logs" />
      </Tabs>

      {vista === "resumen" && <PanelEndpoints />}
      {vista === "tokens" && <TokensPanel />}
      {vista === "logs" && <LogsPanel />}
    </Box>
  );
}
