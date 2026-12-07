import { useMemo, useState } from "react";
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";

import {
  actualizarSistema,
  crearSistema,
  eliminarSistema,
  listarSistemas,
} from "../services/api";
import { mensajeError, useAsyncData } from "../hooks/useAsyncData";
import {
  Aviso,
  ConfirmDialog,
  DataTable,
  FormDialog,
  PageHeader,
  PaginationBar,
  Panel,
  SearchField,
  StatusPill,
  tonoAvatar,
} from "../ui/kit";

const POR_PAGINA = 25;

const FORMULARIO_VACIO = { id: null, nombre: "", prefijo: "", descripcion: "", estado: true };

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const estaActiva = (valor) => {
  if (valor === undefined || valor === null) return true;
  if (typeof valor === "boolean") return valor;
  if (typeof valor === "string") return ["1", "true", "active", "activo"].includes(valor.toLowerCase());

  return Number(valor) === 1;
};

const totalSecciones = (sistema) => (Array.isArray(sistema.categories) ? sistema.categories.length : 0);

function EstadoCategoria({ activa }) {
  const theme = useTheme();

  return (
    <StatusPill
      nombre={activa ? "Activa" : "Inactiva"}
      color={activa ? theme.palette.status.done : theme.palette.status.todo}
      compacto
    />
  );
}

function LogoCategoria({ sistema }) {
  const theme = useTheme();

  if (sistema.logo_url) {
    return (
      <Box
        component="img"
        src={sistema.logo_url}
        alt={sistema.nombre ?? "Logo"}
        sx={{
          width: 26,
          height: 26,
          borderRadius: "6px",
          objectFit: "contain",
          flexShrink: 0,
          backgroundColor: "surface.subtle",
        }}
      />
    );
  }

  const tono = tonoAvatar(sistema.id);

  return (
    <Box
      sx={{
        width: 26,
        height: 26,
        borderRadius: "6px",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        backgroundColor: theme.palette.soft[tono].bg,
        color: theme.palette.soft[tono].fg,
        fontSize: "0.6875rem",
        fontWeight: 600,
        textTransform: "uppercase",
      }}
    >
      {String(sistema.nombre ?? "?").trim().charAt(0) || "?"}
    </Box>
  );
}

export default function SistemasPage() {
  const { datos, cargando, error, recargar } = useAsyncData(listarSistemas, []);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  const sistemas = useMemo(() => (Array.isArray(datos) ? datos : []), [datos]);

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return sistemas
      .filter((sistema) => {
        if (terminos.length === 0) return true;

        const indice = normalizar(
          [sistema.nombre, sistema.prefijo, sistema.descripcion].filter(Boolean).join(" "),
        );

        return terminos.every((termino) => indice.includes(termino));
      })
      .sort((a, b) => String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es"));
  }, [sistemas, busqueda]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const abrirCrear = () => {
    setFormulario(FORMULARIO_VACIO);
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const abrirEditar = (sistema) => {
    setFormulario({
      id: sistema.id,
      nombre: sistema.nombre ?? "",
      prefijo: sistema.prefijo ?? "",
      descripcion: sistema.descripcion ?? "",
      estado: estaActiva(sistema.estado),
    });
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const cerrarFormulario = () => {
    if (guardando) return;

    setDialogoAbierto(false);
    setErrorFormulario(null);
  };

  const guardar = async () => {
    const nombre = formulario.nombre.trim();

    if (nombre.length < 2) {
      setErrorFormulario("Escribe el nombre de la categoría (mínimo 2 caracteres).");
      return;
    }

    const repetida = sistemas.some(
      (sistema) => sistema.id !== formulario.id && normalizar(sistema.nombre) === normalizar(nombre),
    );

    if (repetida) {
      setErrorFormulario("Ya existe una categoría con ese nombre.");
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const prefijo = formulario.prefijo.trim();
      const payload = {
        nombre,
        prefijo: prefijo ? prefijo.toUpperCase() : null,
        descripcion: formulario.descripcion.trim() || null,
        estado: formulario.estado,
      };

      if (formulario.id) await actualizarSistema(formulario.id, payload);
      else await crearSistema(payload);

      setDialogoAbierto(false);
      setErrorAccion(null);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible guardar la categoría."));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setEliminando(true);
    setErrorAccion(null);

    try {
      await eliminarSistema(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar la categoría."));
      setPorEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const columnas = [
    {
      clave: "nombre",
      etiqueta: "Categoría",
      render: (sistema) => (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
          <LogoCategoria sistema={sistema} />
          <Typography
            sx={{
              fontSize: "0.8125rem",
              fontWeight: 500,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {sistema.nombre}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "prefijo",
      etiqueta: "Prefijo",
      ancho: 110,
      render: (sistema) => (
        <Typography
          sx={(theme) => ({
            ...theme.typography.mono,
            fontSize: "0.75rem",
            color: sistema.prefijo ? "text.secondary" : "text.disabled",
          })}
        >
          {sistema.prefijo || "—"}
        </Typography>
      ),
    },
    {
      clave: "secciones",
      etiqueta: "Secciones",
      ancho: 100,
      render: (sistema) => (
        <Typography
          sx={(theme) => ({ ...theme.typography.mono, fontSize: "0.75rem", color: "text.secondary" })}
        >
          {totalSecciones(sistema)}
        </Typography>
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 120,
      render: (sistema) => <EstadoCategoria activa={estaActiva(sistema.estado)} />,
    },
    {
      clave: "acciones",
      etiqueta: "Acciones",
      ancho: 92,
      alinear: "right",
      render: (sistema) => (
        <Stack direction="row" spacing={0.25} sx={{ justifyContent: "flex-end" }}>
          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() => abrirEditar(sistema)}
              aria-label={`Editar ${sistema.nombre}`}
            >
              <EditRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar">
            <IconButton
              size="small"
              onClick={() => setPorEliminar(sistema)}
              aria-label={`Eliminar ${sistema.nombre}`}
            >
              <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    },
  ];

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Categorías"
        descripcion={`${filtrados.length} de ${sistemas.length} categorías que agrupan los tickets del sistema`}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={abrirCrear}
        >
          Nueva categoría
        </Button>
      </PageHeader>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar categoría o prefijo"
          ancho={280}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtrados.length} {filtrados.length === 1 ? "categoría" : "categorías"}
        </Typography>
        {busqueda && (
          <Button
            size="small"
            variant="text"
            onClick={() => {
              setBusqueda("");
              setPagina(1);
            }}
          >
            Limpiar búsqueda
          </Button>
        )}
      </Box>

      <Panel sx={{ mb: 1.5, py: 1.25, px: 1.75, display: "flex", gap: 1, alignItems: "flex-start" }}>
        <InfoOutlinedIcon sx={{ fontSize: 16, color: "text.disabled", mt: 0.125 }} />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          El logo y el acceso público de cada categoría se administran en una fase posterior. Por ahora
          aquí solo se editan los datos básicos.
        </Typography>
      </Panel>

      {error && (
        <Panel sx={{ mb: 1.5, py: 1.25 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      {errorAccion && (
        <Panel sx={{ mb: 1.5, py: 1.25 }}>
          <Aviso>{errorAccion}</Aviso>
        </Panel>
      )}

      <Panel sinPadding>
        <DataTable
          columnas={columnas}
          filas={visibles}
          cargando={cargando}
          vacio={busqueda ? "Ninguna categoría coincide con la búsqueda" : "Todavía no hay categorías"}
          descripcionVacio={
            busqueda
              ? "Ajusta los términos o limpia la búsqueda."
              : "Crea la primera categoría para organizar secciones y tickets."
          }
          footer={
            !cargando && filtrados.length > POR_PAGINA ? (
              <PaginationBar
                pagina={paginaActual}
                porPagina={POR_PAGINA}
                total={filtrados.length}
                onCambiar={setPagina}
              />
            ) : null
          }
        />
      </Panel>

      <FormDialog
        abierto={dialogoAbierto}
        titulo={formulario.id ? "Editar categoría" : "Nueva categoría"}
        descripcion="El prefijo se usa para numerar los folios de los tickets de esta categoría."
        onCerrar={cerrarFormulario}
        onGuardar={guardar}
        guardando={guardando}
        error={errorFormulario}
        textoGuardar={formulario.id ? "Guardar cambios" : "Crear categoría"}
      >
        <TextField
          label="Nombre"
          size="small"
          autoFocus
          value={formulario.nombre}
          onChange={(evento) => setFormulario((previo) => ({ ...previo, nombre: evento.target.value }))}
          inputProps={{ maxLength: 120 }}
        />

        <TextField
          label="Prefijo"
          size="small"
          value={formulario.prefijo}
          onChange={(evento) => setFormulario((previo) => ({ ...previo, prefijo: evento.target.value }))}
          helperText="Ejemplo: SAP, CRM, RED. Se guarda en mayúsculas."
          inputProps={{ maxLength: 12 }}
        />

        <TextField
          label="Descripción"
          size="small"
          multiline
          minRows={3}
          value={formulario.descripcion}
          onChange={(evento) =>
            setFormulario((previo) => ({ ...previo, descripcion: evento.target.value }))
          }
          inputProps={{ maxLength: 500 }}
        />

        <FormControlLabel
          control={
            <Switch
              checked={formulario.estado}
              onChange={(evento) => setFormulario((previo) => ({ ...previo, estado: evento.target.checked }))}
            />
          }
          label="Categoría activa"
        />
      </FormDialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar categoría"
        mensaje={`Se eliminará "${porEliminar?.nombre ?? ""}". Sus secciones y los tickets asociados pueden quedar sin categoría.`}
        onCerrar={() => (eliminando ? null : setPorEliminar(null))}
        onConfirmar={confirmarEliminar}
        guardando={eliminando}
        textoConfirmar="Eliminar"
        peligro
      />
    </Box>
  );
}
