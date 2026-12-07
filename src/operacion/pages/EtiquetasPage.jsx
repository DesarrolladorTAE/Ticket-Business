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
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";

import {
  actualizarEtiqueta,
  crearEtiqueta,
  eliminarEtiqueta,
  listarEtiquetas,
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

const FORMULARIO_VACIO = { id: null, nombre: "", estado: true };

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

function EstadoEtiqueta({ activa }) {
  const theme = useTheme();

  return (
    <StatusPill
      nombre={activa ? "Activa" : "Inactiva"}
      color={activa ? theme.palette.status.done : theme.palette.status.todo}
      compacto
    />
  );
}

export default function EtiquetasPage() {
  const { datos, cargando, error, recargar } = useAsyncData(listarEtiquetas, []);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);
  const [cambiandoId, setCambiandoId] = useState(null);

  const etiquetas = useMemo(() => (Array.isArray(datos) ? datos : []), [datos]);

  const filtradas = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return etiquetas
      .filter((etiqueta) => terminos.every((termino) => normalizar(etiqueta.nombre).includes(termino)))
      .sort((a, b) => String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es"));
  }, [etiquetas, busqueda]);

  const paginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const abrirCrear = () => {
    setFormulario(FORMULARIO_VACIO);
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const abrirEditar = (etiqueta) => {
    setFormulario({ id: etiqueta.id, nombre: etiqueta.nombre ?? "", estado: estaActiva(etiqueta.estado) });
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
      setErrorFormulario("Escribe un nombre de al menos 2 caracteres.");
      return;
    }

    const repetida = etiquetas.some(
      (etiqueta) => normalizar(etiqueta.nombre) === normalizar(nombre) && etiqueta.id !== formulario.id,
    );

    if (repetida) {
      setErrorFormulario("Ya existe una etiqueta con ese nombre.");
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const payload = { nombre, estado: formulario.estado };

      if (formulario.id) await actualizarEtiqueta(formulario.id, payload);
      else await crearEtiqueta(payload);

      setDialogoAbierto(false);
      setErrorAccion(null);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible guardar la etiqueta."));
    } finally {
      setGuardando(false);
    }
  };

  const alternar = async (etiqueta) => {
    setCambiandoId(etiqueta.id);
    setErrorAccion(null);

    try {
      await actualizarEtiqueta(etiqueta.id, {
        nombre: etiqueta.nombre,
        estado: !estaActiva(etiqueta.estado),
      });
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible cambiar el estado de la etiqueta."));
    } finally {
      setCambiandoId(null);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setEliminando(true);
    setErrorAccion(null);

    try {
      await eliminarEtiqueta(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar la etiqueta."));
      setPorEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const columnas = [
    {
      clave: "nombre",
      etiqueta: "Nombre",
      render: (etiqueta) => (
        <Typography sx={{ fontSize: "0.8125rem", fontWeight: 500 }}>{etiqueta.nombre}</Typography>
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 120,
      render: (etiqueta) => <EstadoEtiqueta activa={estaActiva(etiqueta.estado)} />,
    },
    {
      clave: "acciones",
      etiqueta: "Acciones",
      ancho: 132,
      alinear: "right",
      render: (etiqueta) => {
        const activa = estaActiva(etiqueta.estado);

        return (
          <Stack direction="row" spacing={0.25} sx={{ justifyContent: "flex-end" }}>
            <Tooltip title="Editar">
              <IconButton size="small" onClick={() => abrirEditar(etiqueta)} aria-label={`Editar ${etiqueta.nombre}`}>
                <EditRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title={activa ? "Desactivar" : "Activar"}>
              <span>
                <IconButton
                  size="small"
                  disabled={cambiandoId === etiqueta.id}
                  onClick={() => alternar(etiqueta)}
                  aria-label={activa ? `Desactivar ${etiqueta.nombre}` : `Activar ${etiqueta.nombre}`}
                >
                  {activa ? (
                    <VisibilityOffRoundedIcon sx={{ fontSize: 16 }} />
                  ) : (
                    <VisibilityRoundedIcon sx={{ fontSize: 16 }} />
                  )}
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Eliminar">
              <IconButton
                size="small"
                onClick={() => setPorEliminar(etiqueta)}
                aria-label={`Eliminar ${etiqueta.nombre}`}
              >
                <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        );
      },
    },
  ];

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Etiquetas"
        descripcion={`${filtradas.length} de ${etiquetas.length} etiquetas del catálogo`}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={abrirCrear}
        >
          Nueva etiqueta
        </Button>
      </PageHeader>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar etiqueta"
          ancho={260}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtradas.length} {filtradas.length === 1 ? "etiqueta" : "etiquetas"}
        </Typography>
        {busqueda && (
          <Button size="small" variant="text" onClick={() => { setBusqueda(""); setPagina(1); }}>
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
          vacio={busqueda ? "Ninguna etiqueta coincide con la búsqueda" : "Todavía no hay etiquetas"}
          descripcionVacio={
            busqueda
              ? "Ajusta los términos o limpia la búsqueda."
              : "Crea la primera etiqueta para clasificar los tickets."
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
        titulo={formulario.id ? "Editar etiqueta" : "Nueva etiqueta"}
        descripcion="Las etiquetas activas están disponibles al crear o editar tickets."
        onCerrar={cerrarFormulario}
        onGuardar={guardar}
        guardando={guardando}
        error={errorFormulario}
        textoGuardar={formulario.id ? "Guardar cambios" : "Crear etiqueta"}
      >
        <TextField
          label="Nombre"
          size="small"
          autoFocus
          value={formulario.nombre}
          onChange={(evento) => setFormulario((previo) => ({ ...previo, nombre: evento.target.value }))}
          inputProps={{ maxLength: 80 }}
        />
        <FormControlLabel
          control={
            <Switch
              checked={formulario.estado}
              onChange={(evento) => setFormulario((previo) => ({ ...previo, estado: evento.target.checked }))}
            />
          }
          label="Etiqueta activa"
        />
      </FormDialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar etiqueta"
        mensaje={`Se eliminará "${porEliminar?.nombre ?? ""}" y se quitará de los tickets que la tengan asignada. Esta acción no se puede deshacer.`}
        onCerrar={() => (eliminando ? null : setPorEliminar(null))}
        onConfirmar={confirmarEliminar}
        guardando={eliminando}
        textoConfirmar="Eliminar"
        peligro
      />
    </Box>
  );
}
