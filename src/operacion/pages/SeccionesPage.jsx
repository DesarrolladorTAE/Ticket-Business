import { useMemo, useState } from "react";
import {
  Box,
  Button,
  FormControlLabel,
  IconButton,
  MenuItem,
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

import {
  actualizarSeccion,
  crearSeccion,
  eliminarSeccion,
  listarOpcionesSistemas,
  listarSecciones,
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
} from "../ui/kit";

const POR_PAGINA = 25;

const FORMULARIO_VACIO = { id: null, nombre: "", system_id: "", estado: true };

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

const cargarCatalogos = async () => {
  const [secciones, sistemas] = await Promise.all([
    listarSecciones(),
    listarOpcionesSistemas().catch(() => []),
  ]);

  return { secciones, sistemas };
};

function EstadoSeccion({ activa }) {
  const theme = useTheme();

  return (
    <StatusPill
      nombre={activa ? "Activa" : "Inactiva"}
      color={activa ? theme.palette.status.done : theme.palette.status.todo}
      compacto
    />
  );
}

export default function SeccionesPage() {
  const { datos, cargando, error, recargar } = useAsyncData(cargarCatalogos, []);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  const secciones = useMemo(() => (Array.isArray(datos?.secciones) ? datos.secciones : []), [datos]);
  const sistemas = useMemo(() => (Array.isArray(datos?.sistemas) ? datos.sistemas : []), [datos]);

  const nombreSistema = useMemo(() => {
    const mapa = new Map(sistemas.map((sistema) => [String(sistema.id), sistema.nombre]));

    return (id) => mapa.get(String(id)) ?? "Sin categoría";
  }, [sistemas]);

  const filtradas = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return secciones
      .filter((seccion) => {
        if (terminos.length === 0) return true;

        const indice = normalizar([seccion.nombre, seccion.code, nombreSistema(seccion.system_id)].join(" "));

        return terminos.every((termino) => indice.includes(termino));
      })
      .sort((a, b) => {
        const porSistema = String(nombreSistema(a.system_id)).localeCompare(
          String(nombreSistema(b.system_id)),
          "es",
        );

        return porSistema !== 0 ? porSistema : String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es");
      });
  }, [secciones, busqueda, nombreSistema]);

  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const abrirCrear = () => {
    setFormulario({ ...FORMULARIO_VACIO, system_id: sistemas[0]?.id ?? "" });
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const abrirEditar = (seccion) => {
    setFormulario({
      id: seccion.id,
      nombre: seccion.nombre ?? "",
      system_id: seccion.system_id ?? "",
      estado: estaActiva(seccion.estado),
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
      setErrorFormulario("Escribe el nombre de la sección (mínimo 2 caracteres).");
      return;
    }

    if (!formulario.system_id) {
      setErrorFormulario("Selecciona la categoría a la que pertenece la sección.");
      return;
    }

    const repetida = secciones.some(
      (seccion) =>
        seccion.id !== formulario.id &&
        String(seccion.system_id) === String(formulario.system_id) &&
        normalizar(seccion.nombre) === normalizar(nombre),
    );

    if (repetida) {
      setErrorFormulario("Esa categoría ya tiene una sección con el mismo nombre.");
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const payload = { nombre, system_id: formulario.system_id, estado: formulario.estado };

      if (formulario.id) await actualizarSeccion(formulario.id, payload);
      else await crearSeccion(payload);

      setDialogoAbierto(false);
      setErrorAccion(null);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible guardar la sección."));
    } finally {
      setGuardando(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setEliminando(true);
    setErrorAccion(null);

    try {
      await eliminarSeccion(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar la sección."));
      setPorEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const columnas = [
    {
      clave: "nombre",
      etiqueta: "Sección",
      render: (seccion) => (
        <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500 }}>{seccion.nombre}</Typography>
      ),
    },
    {
      clave: "system_id",
      etiqueta: "Categoría",
      ancho: 190,
      render: (seccion) => (
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {nombreSistema(seccion.system_id)}
        </Typography>
      ),
    },
    {
      clave: "code",
      etiqueta: "Código",
      ancho: 150,
      render: (seccion) => (
        <Typography
          sx={(theme) => ({
            ...theme.typography.mono,
            fontSize: "0.75rem",
            color: seccion.code ? "text.secondary" : "text.disabled",
          })}
        >
          {seccion.code || "—"}
        </Typography>
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 120,
      render: (seccion) => <EstadoSeccion activa={estaActiva(seccion.estado)} />,
    },
    {
      clave: "acciones",
      etiqueta: "Acciones",
      ancho: 92,
      alinear: "right",
      render: (seccion) => (
        <Stack direction="row" spacing={0.25} sx={{ justifyContent: "flex-end" }}>
          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() => abrirEditar(seccion)}
              aria-label={`Editar ${seccion.nombre}`}
            >
              <EditRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar">
            <IconButton
              size="small"
              onClick={() => setPorEliminar(seccion)}
              aria-label={`Eliminar ${seccion.nombre}`}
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
        titulo="Secciones"
        descripcion={`${filtradas.length} de ${secciones.length} secciones que clasifican los tickets por categoría`}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={abrirCrear}
        >
          Nueva sección
        </Button>
      </PageHeader>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar sección, categoría o código"
          ancho={300}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtradas.length} {filtradas.length === 1 ? "sección" : "secciones"}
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
          vacio={busqueda ? "Ninguna sección coincide con la búsqueda" : "Todavía no hay secciones"}
          descripcionVacio={
            busqueda
              ? "Ajusta los términos o limpia la búsqueda."
              : "Crea la primera sección para clasificar los tickets de cada categoría."
          }
          footer={
            !cargando && filtradas.length > POR_PAGINA ? (
              <PaginationBar
                pagina={paginaActual}
                porPagina={POR_PAGINA}
                total={filtradas.length}
                onCambiar={setPagina}
              />
            ) : null
          }
        />
      </Panel>

      <FormDialog
        abierto={dialogoAbierto}
        titulo={formulario.id ? "Editar sección" : "Nueva sección"}
        descripcion="Cada sección pertenece a una categoría y agrupa los tickets del mismo tema."
        onCerrar={cerrarFormulario}
        onGuardar={guardar}
        guardando={guardando}
        error={errorFormulario}
        textoGuardar={formulario.id ? "Guardar cambios" : "Crear sección"}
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
          select
          label="Categoría"
          size="small"
          value={formulario.system_id}
          onChange={(evento) => setFormulario((previo) => ({ ...previo, system_id: evento.target.value }))}
          helperText={sistemas.length === 0 ? "No hay categorías disponibles." : undefined}
          disabled={sistemas.length === 0}
        >
          {sistemas.map((sistema) => (
            <MenuItem key={sistema.id} value={sistema.id}>
              {sistema.nombre}
            </MenuItem>
          ))}
        </TextField>

        <FormControlLabel
          control={
            <Switch
              checked={formulario.estado}
              onChange={(evento) => setFormulario((previo) => ({ ...previo, estado: evento.target.checked }))}
            />
          }
          label="Sección activa"
        />
      </FormDialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar sección"
        mensaje={`Se eliminará "${porEliminar?.nombre ?? ""}". Los tickets que la tengan asignada quedarán sin sección.`}
        onCerrar={() => (eliminando ? null : setPorEliminar(null))}
        onConfirmar={confirmarEliminar}
        guardando={eliminando}
        textoConfirmar="Eliminar"
        peligro
      />
    </Box>
  );
}
