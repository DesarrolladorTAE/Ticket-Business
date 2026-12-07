import { useMemo, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import GroupRoundedIcon from "@mui/icons-material/GroupRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

import {
  actualizarGrupoSoporte,
  agregarAgenteGrupo,
  crearGrupoSoporte,
  eliminarGrupoSoporte,
  listarGruposSoporte,
  listarMiembrosSoporte,
  listarOpcionesSistemas,
  quitarAgenteGrupo,
} from "../services/api";
import { mensajeError, useAsyncData } from "../hooks/useAsyncData";
import { persona } from "../services/adapters";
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
  TagChip,
  tonoAvatar,
} from "../ui/kit";

const POR_PAGINA = 25;

const FORMULARIO_VACIO = { id: null, nombre: "", descripcion: "", system_ids: [] };

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const estaActivo = (valor) => {
  if (valor === undefined || valor === null) return true;
  if (typeof valor === "boolean") return valor;
  if (typeof valor === "string") return ["1", "true", "active", "activo"].includes(valor.toLowerCase());

  return Number(valor) === 1;
};

const idsDeSistemas = (grupo) =>
  (Array.isArray(grupo.systems) ? grupo.systems : [])
    .map((item) => (item && typeof item === "object" ? item.id : item))
    .filter((id) => id !== undefined && id !== null);

const cargarDatos = async () => {
  const [grupos, sistemas, miembros] = await Promise.all([
    listarGruposSoporte(),
    listarOpcionesSistemas().catch(() => []),
    listarMiembrosSoporte().catch(() => []),
  ]);

  return { grupos, sistemas, miembros };
};

function EstadoGrupo({ activo }) {
  const theme = useTheme();

  return (
    <StatusPill
      nombre={activo ? "Activo" : "Inactivo"}
      color={activo ? theme.palette.status.done : theme.palette.status.todo}
      compacto
    />
  );
}

function SistemasGrupo({ grupo, nombreSistema }) {
  const theme = useTheme();
  const lista = Array.isArray(grupo.systems) ? grupo.systems : [];

  if (lista.length === 0) {
    return (
      <Typography variant="caption" sx={{ color: "text.disabled" }}>
        Sin categorías
      </Typography>
    );
  }

  const nombres = lista.map((item) =>
    item && typeof item === "object" ? item.nombre : nombreSistema(item),
  );
  const visibles = nombres.slice(0, 3);
  const restantes = nombres.length - visibles.length;

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, alignItems: "center" }}>
      {visibles.map((nombre, indice) => (
        <TagChip key={`${nombre}-${indice}`} nombre={nombre ?? "Sin nombre"} />
      ))}
      {restantes > 0 && <TagChip nombre={`+${restantes}`} color={theme.palette.text.secondary} />}
    </Box>
  );
}

function AgentesGrupo({ agentes }) {
  const theme = useTheme();

  if (agentes.length === 0) {
    return (
      <Typography variant="caption" sx={{ color: "text.disabled" }}>
        Sin agentes
      </Typography>
    );
  }

  const visibles = agentes.slice(0, 4);
  const restantes = agentes.length - visibles.length;

  return (
    <Box sx={{ display: "flex", alignItems: "center" }}>
      {visibles.map((agente, indice) => {
        const datos = persona(agente) ?? { nombre: "Agente", iniciales: "?" };
        const tono = tonoAvatar(agente?.id ?? indice);

        return (
          <Tooltip key={agente?.id ?? indice} title={datos.nombre ?? "Agente"} arrow>
            <Avatar
              sx={{
                width: 22,
                height: 22,
                ml: indice === 0 ? 0 : -0.75,
                fontSize: "0.625rem",
                fontWeight: 600,
                border: 2,
                borderColor: "background.paper",
                backgroundColor: theme.palette.soft[tono].bg,
                color: theme.palette.soft[tono].fg,
              }}
            >
              {datos.iniciales}
            </Avatar>
          </Tooltip>
        );
      })}
      {restantes > 0 && (
        <Typography
          variant="caption"
          sx={{ ml: 0.75, color: "text.secondary" }}
        >
          +{restantes}
        </Typography>
      )}
    </Box>
  );
}

function FilaMiembro({ integrante, ocupado, onQuitar }) {
  const theme = useTheme();
  const datos = persona(integrante) ?? { id: integrante?.id, nombre: "Agente", iniciales: "?" };
  const tono = tonoAvatar(datos.id);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1,
        border: 1,
        borderColor: "divider",
        borderRadius: "8px",
        px: 1.25,
        py: 0.75,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        <Avatar
          sx={{
            width: 26,
            height: 26,
            fontSize: "0.625rem",
            fontWeight: 600,
            backgroundColor: theme.palette.soft[tono].bg,
            color: theme.palette.soft[tono].fg,
          }}
        >
          {datos.iniciales}
        </Avatar>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: "0.8125rem",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {datos.nombre}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {datos.email ?? "Sin correo"}
          </Typography>
        </Box>
      </Box>
      <Tooltip title="Quitar del grupo">
        <span>
          <IconButton
            size="small"
            disabled={ocupado}
            onClick={() => onQuitar(datos.id)}
            aria-label={`Quitar a ${datos.nombre}`}
          >
            <CloseRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </span>
      </Tooltip>
    </Box>
  );
}

export default function GruposSoportePage() {
  const { datos, cargando, error, recargar } = useAsyncData(cargarDatos, []);
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);
  const [grupoMiembros, setGrupoMiembros] = useState(null);
  const [miembros, setMiembros] = useState([]);
  const [seleccion, setSeleccion] = useState("");
  const [agregando, setAgregando] = useState(false);
  const [quitandoId, setQuitandoId] = useState(null);
  const [errorMiembros, setErrorMiembros] = useState(null);

  const grupos = useMemo(() => (Array.isArray(datos?.grupos) ? datos.grupos : []), [datos]);
  const sistemas = useMemo(() => (Array.isArray(datos?.sistemas) ? datos.sistemas : []), [datos]);
  const miembrosSoporte = useMemo(
    () => (Array.isArray(datos?.miembros) ? datos.miembros : []),
    [datos],
  );

  const nombreSistema = useMemo(() => {
    const mapa = new Map(sistemas.map((sistema) => [String(sistema.id), sistema.nombre]));

    return (id) => mapa.get(String(id)) ?? `Categoría ${id}`;
  }, [sistemas]);

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return grupos
      .filter((grupo) => {
        if (terminos.length === 0) return true;

        const indice = normalizar(
          [grupo.nombre, grupo.descripcion, ...idsDeSistemas(grupo).map(nombreSistema)].filter(Boolean).join(" "),
        );

        return terminos.every((termino) => indice.includes(termino));
      })
      .sort((a, b) => String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es"));
  }, [grupos, busqueda, nombreSistema]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const disponibles = useMemo(
    () =>
      miembrosSoporte.filter(
        (candidato) => !miembros.some((integrante) => String(integrante?.id) === String(candidato.id)),
      ),
    [miembrosSoporte, miembros],
  );

  const abrirCrear = () => {
    setFormulario(FORMULARIO_VACIO);
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const abrirEditar = (grupo) => {
    setFormulario({
      id: grupo.id,
      nombre: grupo.nombre ?? "",
      descripcion: grupo.descripcion ?? "",
      system_ids: idsDeSistemas(grupo),
    });
    setErrorFormulario(null);
    setDialogoAbierto(true);
  };

  const cerrarFormulario = () => {
    if (guardando) return;

    setDialogoAbierto(false);
    setErrorFormulario(null);
  };

  const alternarSistema = (id) =>
    setFormulario((previo) => ({
      ...previo,
      system_ids: previo.system_ids.some((valor) => String(valor) === String(id))
        ? previo.system_ids.filter((valor) => String(valor) !== String(id))
        : [...previo.system_ids, id],
    }));

  const guardar = async () => {
    const nombre = formulario.nombre.trim();

    if (nombre.length < 2) {
      setErrorFormulario("Escribe el nombre del grupo (mínimo 2 caracteres).");
      return;
    }

    if (formulario.system_ids.length === 0) {
      setErrorFormulario("Selecciona al menos una categoría para el grupo.");
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const payload = {
        nombre,
        descripcion: formulario.descripcion.trim(),
        system_ids: formulario.system_ids,
      };

      if (formulario.id) await actualizarGrupoSoporte(formulario.id, payload);
      else await crearGrupoSoporte(payload);

      setDialogoAbierto(false);
      setErrorAccion(null);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible guardar el grupo de soporte."));
    } finally {
      setGuardando(false);
    }
  };

  const abrirMiembros = (grupo) => {
    setGrupoMiembros(grupo);
    setMiembros(Array.isArray(grupo.agents) ? grupo.agents : []);
    setSeleccion("");
    setErrorMiembros(null);
  };

  const cerrarMiembros = () => {
    if (agregando || quitandoId !== null) return;

    setGrupoMiembros(null);
    setSeleccion("");
    setErrorMiembros(null);
  };

  const agregarMiembro = async () => {
    if (!seleccion) {
      setErrorMiembros("Selecciona un agente para agregar.");
      return;
    }

    const candidato = miembrosSoporte.find((integrante) => String(integrante.id) === String(seleccion));

    if (!candidato) {
      setErrorMiembros("El agente seleccionado ya no está disponible.");
      return;
    }

    setAgregando(true);
    setErrorMiembros(null);

    try {
      await agregarAgenteGrupo(grupoMiembros.id, candidato.id);
      setMiembros((previos) => [...previos, candidato]);
      setSeleccion("");
      recargar();
    } catch (fallo) {
      setErrorMiembros(mensajeError(fallo, "No fue posible agregar al agente."));
    } finally {
      setAgregando(false);
    }
  };

  const quitarMiembro = async (id) => {
    setQuitandoId(id);
    setErrorMiembros(null);

    try {
      await quitarAgenteGrupo(grupoMiembros.id, id);
      setMiembros((previos) => previos.filter((integrante) => String(integrante?.id) !== String(id)));
      recargar();
    } catch (fallo) {
      setErrorMiembros(mensajeError(fallo, "No fue posible quitar al agente."));
    } finally {
      setQuitandoId(null);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setEliminando(true);
    setErrorAccion(null);

    try {
      await eliminarGrupoSoporte(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar el grupo de soporte."));
      setPorEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  const columnas = [
    {
      clave: "nombre",
      etiqueta: "Grupo",
      render: (grupo) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: "0.8125rem",
              fontWeight: 500,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {grupo.nombre}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: "block",
              color: "text.secondary",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {grupo.descripcion || "Sin descripción"}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "sistemas",
      etiqueta: "Sistemas",
      ancho: 230,
      render: (grupo) => <SistemasGrupo grupo={grupo} nombreSistema={nombreSistema} />,
    },
    {
      clave: "agentes",
      etiqueta: "Agentes",
      ancho: 130,
      render: (grupo) => (
        <AgentesGrupo agentes={Array.isArray(grupo.agents) ? grupo.agents : []} />
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 110,
      render: (grupo) => <EstadoGrupo activo={estaActivo(grupo.status)} />,
    },
    {
      clave: "acciones",
      etiqueta: "Acciones",
      ancho: 122,
      alinear: "right",
      render: (grupo) => (
        <Stack direction="row" spacing={0.25} sx={{ justifyContent: "flex-end" }}>
          <Tooltip title="Editar">
            <IconButton
              size="small"
              onClick={() => abrirEditar(grupo)}
              aria-label={`Editar ${grupo.nombre}`}
            >
              <EditRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Miembros">
            <IconButton
              size="small"
              onClick={() => abrirMiembros(grupo)}
              aria-label={`Miembros de ${grupo.nombre}`}
            >
              <GroupRoundedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Eliminar">
            <IconButton
              size="small"
              onClick={() => setPorEliminar(grupo)}
              aria-label={`Eliminar ${grupo.nombre}`}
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
        titulo="Grupos de soporte"
        descripcion={`${filtrados.length} de ${grupos.length} grupos que atienden las categorías del sistema`}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={abrirCrear}
        >
          Nuevo grupo
        </Button>
      </PageHeader>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar grupo, descripción o categoría"
          ancho={310}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtrados.length} {filtrados.length === 1 ? "grupo" : "grupos"}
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
          vacio={busqueda ? "Ningún grupo coincide con la búsqueda" : "Todavía no hay grupos de soporte"}
          descripcionVacio={
            busqueda
              ? "Ajusta los términos o limpia la búsqueda."
              : "Crea el primer grupo y asigna las categorías que atiende."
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
        titulo={formulario.id ? "Editar grupo de soporte" : "Nuevo grupo de soporte"}
        descripcion="Los grupos reciben los tickets de las categorías que tengan asignadas."
        onCerrar={cerrarFormulario}
        onGuardar={guardar}
        guardando={guardando}
        error={errorFormulario}
        textoGuardar={formulario.id ? "Guardar cambios" : "Crear grupo"}
        ancho={500}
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
          label="Descripción"
          size="small"
          multiline
          minRows={2}
          value={formulario.descripcion}
          onChange={(evento) =>
            setFormulario((previo) => ({ ...previo, descripcion: evento.target.value }))
          }
          inputProps={{ maxLength: 500 }}
        />

        <Box>
          <Typography variant="overline" sx={{ color: "text.disabled", display: "block", mb: 0.25 }}>
            Categorías
          </Typography>
          {sistemas.length === 0 ? (
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              No hay categorías disponibles.
            </Typography>
          ) : (
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
              {sistemas.map((sistema) => {
                const activo = formulario.system_ids.some(
                  (valor) => String(valor) === String(sistema.id),
                );

                return (
                  <Chip
                    key={sistema.id}
                    label={sistema.nombre}
                    size="small"
                    variant={activo ? "filled" : "outlined"}
                    onClick={() => alternarSistema(sistema.id)}
                    sx={
                      activo
                        ? (theme) => ({
                            backgroundColor: theme.palette.action.selected,
                            color: theme.palette.primary.main,
                          })
                        : undefined
                    }
                  />
                );
              })}
            </Box>
          )}
          <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
            {formulario.system_ids.length} seleccionada(s).
          </Typography>
        </Box>
      </FormDialog>

      <Dialog
        open={Boolean(grupoMiembros)}
        onClose={cerrarMiembros}
        aria-labelledby="miembros-dialog-titulo"
        slotProps={{ paper: { sx: { width: 480, maxWidth: "calc(100% - 32px)" } } }}
      >
        <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
          <Typography id="miembros-dialog-titulo" variant="h3">
            Miembros del grupo
          </Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
            {grupoMiembros?.nombre ?? ""} · {miembros.length} {miembros.length === 1 ? "agente asignado" : "agentes asignados"}
          </Typography>
        </Box>

        <Divider />

        <DialogContent sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.5 }}>
          {miembros.length === 0 ? (
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              Este grupo todavía no tiene agentes asignados.
            </Typography>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {miembros.map((integrante, indice) => (
                <FilaMiembro
                  key={integrante?.id ?? indice}
                  integrante={integrante}
                  ocupado={quitandoId !== null && String(quitandoId) === String(integrante?.id)}
                  onQuitar={quitarMiembro}
                />
              ))}
            </Box>
          )}

          <Divider />

          <Box sx={{ display: "flex", gap: 1, alignItems: "flex-start" }}>
            <TextField
              select
              size="small"
              label="Agregar agente"
              value={seleccion}
              onChange={(evento) => setSeleccion(evento.target.value)}
              disabled={agregando || disponibles.length === 0}
              helperText={
                disponibles.length === 0 ? "Todos los agentes disponibles ya están en el grupo." : undefined
              }
              sx={{ flex: 1, minWidth: 0 }}
            >
              {disponibles.map((candidato) => {
                const datosAgente = persona(candidato);

                return (
                  <MenuItem key={candidato.id} value={String(candidato.id)}>
                    {datosAgente?.nombre ?? "Agente"}
                  </MenuItem>
                );
              })}
            </TextField>
            <Button
              variant="outlined"
              onClick={agregarMiembro}
              disabled={agregando || !seleccion}
              sx={{ mt: 0.25 }}
            >
              {agregando ? "Agregando…" : "Agregar"}
            </Button>
          </Box>

          {errorMiembros && <Aviso>{errorMiembros}</Aviso>}
        </DialogContent>

        <Divider />

        <DialogActions sx={{ p: 2 }}>
          <Button variant="text" onClick={cerrarMiembros} disabled={agregando}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar grupo de soporte"
        mensaje={`Se eliminará "${porEliminar?.nombre ?? ""}" y sus agentes dejarán de recibir tickets de las categorías asignadas.`}
        onCerrar={() => (eliminando ? null : setPorEliminar(null))}
        onConfirmar={confirmarEliminar}
        guardando={eliminando}
        textoConfirmar="Eliminar"
        peligro
      />
    </Box>
  );
}
