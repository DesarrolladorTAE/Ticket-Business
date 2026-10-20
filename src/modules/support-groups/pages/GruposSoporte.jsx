import { useEffect, useMemo, useState } from "react";
import axiosCliente from "../../../services/axiosCliente";
import { useAuth } from "../../../auth/context/AuthContext";

import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import DeleteIcon from "@mui/icons-material/Delete";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";

const normalizarRol = (rol) => {
  return String(rol || "")
    .trim()
    .toLowerCase();
};

const normalizarTexto = (valor) => {
  return String(valor || "")
    .trim()
    .toLowerCase();
};

function GruposSoporte() {
  const { user } = useAuth();
  const [miembrosDialog, setMiembrosDialog] = useState(null);
  const [categoriasGrupoId, setCategoriasGrupoId] = useState(null);
  const [busquedaCategoria, setBusquedaCategoria] = useState("");

  const rolesBase = Array.isArray(user?.roles) ? user.roles : [];
  const rolEmpresa = user?.company_role || user?.role || null;

  const rolesNormalizados = rolEmpresa
    ? [normalizarRol(rolEmpresa)]
    : rolesBase.map((rol) => normalizarRol(rol));

  const isAdmin =
    rolesNormalizados.includes("administrador") ||
    rolesNormalizados.includes("admin");

  const isSupervisor = rolesNormalizados.includes("supervisor");
  const puedeGestionar = isAdmin || isSupervisor;

  const [crearAbierto, setCrearAbierto] = useState(false);
  const [grupos, setGrupos] = useState([]);
  const grupoCategorias = grupos.find((grupo) => grupo.id === categoriasGrupoId);
  const grupoMiembros = grupos.find((grupo) => grupo.id === miembrosDialog?.id);
  const [miembros, setMiembros] = useState([]);
  const [categoriasDisponibles, setCategoriasDisponibles] = useState([]);
  const [categoriasActivas, setCategoriasActivas] = useState([]);

  const [formulario, setFormulario] = useState({
    nombre: "",
    descripcion: "",
    system_ids: [],
  });

  const [agenteSeleccionado, setAgenteSeleccionado] = useState({});
  const [busqueda, setBusqueda] = useState("");

  const [modalEditarAbierto, setModalEditarAbierto] = useState(false);
  const [grupoEditando, setGrupoEditando] = useState(null);

  const [formularioEdicion, setFormularioEdicion] = useState({
    nombre: "",
    descripcion: "",
    system_ids: [],
  });

  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState("");
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(6);

  const [loading, setLoading] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [warning, setWarning] = useState("");
  const [eliminandoId, setEliminandoId] = useState(null);
  const [grupoEliminar, setGrupoEliminar] = useState(null);
  const [errorEliminar, setErrorEliminar] = useState("");

  /*
   * En la edición se muestran todas las categorías activas
   * de la empresa. Las que ya pertenecen al grupo actual
   * aparecen seleccionadas y las demás pueden reasignarse
   * al guardar los cambios.
   */
  const categoriasParaEdicion = useMemo(() => {
    if (!grupoEditando) {
      return [];
    }

    return [...new Map([...categoriasActivas, ...(grupoEditando.systems || [])].map((item) => [Number(item.id), item])).values()];
  }, [grupoEditando, categoriasActivas]);

  useEffect(() => {
    obtenerDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setPage(0);
  }, [busqueda, rowsPerPage, grupos.length]);

  const normalizarRespuesta = (res) => {
    return res?.data?.data || res?.data || [];
  };

  const obtenerGrupos = async () => {
    const resGrupos = await axiosCliente.get("/support-groups");
    setGrupos(normalizarRespuesta(resGrupos));
  };

  const obtenerMiembros = async () => {
    try {
      const res = await axiosCliente.get("/support-members");

      setMiembros(normalizarRespuesta(res));
      setWarning("");
    } catch (error) {
      console.log("ERROR MIEMBROS:", error.response?.data || error);

      setMiembros([]);

      if (puedeGestionar) {
        setWarning(
          "Los grupos se cargaron correctamente, pero no se pudo cargar la lista de miembros disponibles.",
        );
      }
    }
  };

  const obtenerCategoriasDisponibles = async () => {
    try {
      const res = await axiosCliente.get("/systems");
      const categorias = normalizarRespuesta(res);

      const activas = categorias.filter(
        (categoria) => Number(categoria.estado) === 1,
      );

      setCategoriasActivas(activas);

      setCategoriasDisponibles(activas);
    } catch (error) {
      console.log("ERROR CATEGORIAS:", error.response?.data || error);
      setCategoriasActivas([]);
      setCategoriasDisponibles([]);
    }
  };

  const obtenerDatos = async () => {
    setLoading(true);
    setError("");
    setWarning("");

    try {
      await obtenerGrupos();

      if (puedeGestionar) {
        await obtenerMiembros();
        await obtenerCategoriasDisponibles();
      }
    } catch (error) {
      console.log("ERROR GRUPOS:", error.response?.data || error);
      setError(
        error.response?.data?.message ||
          "No se pudieron cargar los grupos de soporte.",
      );
    } finally {
      setLoading(false);
    }
  };

  const cambiarValor = (e) => {
    const { name, value } = e.target;

    setFormulario((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const cambiarCategorias = (e) => {
    const value = e.target.value;

    const valores = Array.isArray(value)
      ? value
      : String(value || "").split(",");

    const ids = valores
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);

    setFormulario((prev) => ({
      ...prev,
      system_ids: ids,
    }));

    setError("");
  };

  const crearGrupo = async (e) => {
    e.preventDefault();

    if (!puedeGestionar) {
      setError("No tienes permiso para crear grupos de soporte.");
      setOk("");
      return;
    }

    if (!formulario.system_ids.length) {
      setError("Selecciona al menos una categoría.");
      setOk("");
      return;
    }

    setError("");
    setOk("");
    setCargando(true);

    try {
      await axiosCliente.post("/support-groups", formulario);

      setFormulario({
        nombre: "",
        descripcion: "",
        system_ids: [],
      });

      setCrearAbierto(false);
      setOk("Grupo creado correctamente.");
      await obtenerDatos();
    } catch (error) {
      console.log("ERROR CREAR GRUPO:", error.response?.data || error);

      const errores = error.response?.data?.errors;

      if (errores) {
        setError(Object.values(errores).flat().join(" "));
      } else {
        setError(error.response?.data?.message || "No se pudo crear el grupo");
      }
    } finally {
      setCargando(false);
    }
  };

  /*
   * Abre el modal de edición y carga las categorías que
   * actualmente pertenecen al grupo.
   */
  const abrirEditarGrupo = (grupo) => {
    if (!puedeGestionar) return;

    const systemIds = Array.isArray(grupo.systems)
      ? grupo.systems
          .map((categoria) => Number(categoria.id))
          .filter((id) => Number.isInteger(id) && id > 0)
      : [];

    setGrupoEditando(grupo);

    setFormularioEdicion({
      nombre: grupo.nombre || "",
      descripcion: grupo.descripcion || "",
      system_ids: systemIds,
    });

    setErrorEdicion("");
    setModalEditarAbierto(true);
  };

  const cerrarEditarGrupo = () => {
    if (guardandoEdicion) return;

    setModalEditarAbierto(false);
    setGrupoEditando(null);
    setErrorEdicion("");

    setFormularioEdicion({
      nombre: "",
      descripcion: "",
      system_ids: [],
    });
  };

  const cambiarValorEdicion = (e) => {
    const { name, value } = e.target;

    setFormularioEdicion((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  /*
   * Agrega o quita una categoría sin reemplazar las demás
   * que ya estaban seleccionadas en el grupo.
   */
  const alternarCategoriaEdicion = (categoriaId) => {
    const id = Number(categoriaId);

    if (!Number.isInteger(id) || id <= 0) return;

    setFormularioEdicion((prev) => {
      const actuales = Array.isArray(prev.system_ids)
        ? prev.system_ids.map((valor) => Number(valor))
        : [];

      const seleccionada = actuales.includes(id);

      return {
        ...prev,
        system_ids: seleccionada
          ? actuales.filter((valor) => valor !== id)
          : [...actuales, id],
      };
    });

    setErrorEdicion("");
  };

  const guardarEdicionGrupo = async (e) => {
    e.preventDefault();

    if (!grupoEditando?.id || guardandoEdicion) return;

    const nombre = formularioEdicion.nombre.trim();

    if (!nombre) {
      setErrorEdicion("El nombre del grupo es obligatorio.");
      return;
    }

    if (!formularioEdicion.system_ids.length) {
      setErrorEdicion("Selecciona al menos una categoría.");
      return;
    }

    setGuardandoEdicion(true);
    setErrorEdicion("");
    setError("");
    setOk("");

    try {
      const respuesta = await axiosCliente.put(
        `/support-groups/${grupoEditando.id}`,
        {
          nombre,
          descripcion: formularioEdicion.descripcion.trim(),
          system_ids: formularioEdicion.system_ids,
        },
      );

      setOk(
        respuesta.data?.message ||
          "Grupo y categorías actualizados correctamente.",
      );

      setModalEditarAbierto(false);
      setGrupoEditando(null);
      setErrorEdicion("");

      setFormularioEdicion({
        nombre: "",
        descripcion: "",
        system_ids: [],
      });

      /*
       * Se vuelven a cargar todos los datos porque las categorías
       * disponibles pudieron cambiar después de la edición.
       */
      await obtenerDatos();
    } catch (error) {
      console.log("ERROR EDITAR GRUPO:", error.response?.data || error);

      const errores = error.response?.data?.errors;

      if (errores) {
        setErrorEdicion(Object.values(errores).flat().join(" "));
      } else {
        setErrorEdicion(
          error.response?.data?.message ||
            "No fue posible actualizar el grupo.",
        );
      }
    } finally {
      setGuardandoEdicion(false);
    }
  };

  const cambiarAgenteGrupo = (grupoId, userId) => {
    setAgenteSeleccionado((prev) => ({
      ...prev,
      [grupoId]: userId,
    }));
  };

  const agregarAgente = async (grupoId) => {
    if (!puedeGestionar) {
      setError("No tienes permiso para agregar agentes a grupos.");
      setOk("");
      return;
    }

    const userId = agenteSeleccionado[grupoId];

    if (!userId) {
      setError("Selecciona un agente.");
      setOk("");
      return;
    }

    try {
      setError("");
      setOk("");

      await axiosCliente.post(`/support-groups/${grupoId}/agents`, {
        user_id: userId,
      });

      setAgenteSeleccionado((prev) => ({
        ...prev,
        [grupoId]: "",
      }));

      setOk("Agente agregado correctamente.");
      await obtenerDatos();
    } catch (error) {
      console.log("ERROR AGREGAR AGENTE:", error.response?.data || error);
      setError(error.response?.data?.message || "No se pudo agregar el agente");
    }
  };

  const quitarAgente = async (grupoId, userId) => {
    if (!puedeGestionar) {
      setError("No tienes permiso para quitar agentes de grupos.");
      setOk("");
      return;
    }

    const confirmar = window.confirm(
      "¿Seguro que deseas quitar este agente del grupo?",
    );

    if (!confirmar) return;

    try {
      setError("");
      setOk("");

      await axiosCliente.delete(`/support-groups/${grupoId}/agents/${userId}`);

      setOk("Agente quitado correctamente.");
      await obtenerDatos();
    } catch (error) {
      console.log("ERROR QUITAR AGENTE:", error.response?.data || error);
      setError(error.response?.data?.message || "No se pudo quitar el agente");
    }
  };

  const eliminarGrupo = async (grupo) => {
    if (!puedeGestionar || eliminandoId !== null) return;

    setEliminandoId(grupo.id);
    setError("");
    setOk("");
    try {
      setErrorEliminar("");
      await axiosCliente.delete(`/support-groups/${grupo.id}`);
      setGrupos((actuales) => actuales.filter((item) => item.id !== grupo.id));
      setGrupoEliminar(null);
      setOk("Grupo eliminado correctamente.");
    } catch (error) {
      setErrorEliminar(error.response?.data?.message || "No se pudo eliminar el grupo.");
    } finally {
      setEliminandoId(null);
    }
  };

  const nombreAgente = (agente) =>
    `${agente.name || ""} ${agente.apellido_paterno || ""} ${
      agente.apellido_materno || ""
    }`.trim();

  const inicialAgente = (agente) => {
    const nombre = nombreAgente(agente);
    return nombre ? nombre.charAt(0).toUpperCase() : "A";
  };

  const gruposFiltrados = useMemo(() => {
    const texto = normalizarTexto(busqueda);

    if (!texto) return grupos;

    return grupos.filter((grupo) => {
      const agentesGrupo = (grupo.agents || [])
        .map((agente) => `${nombreAgente(agente)} ${agente.email || ""}`)
        .join(" ");

      const categoriasGrupo = (grupo.systems || [])
        .map(
          (categoria) => `${categoria.nombre || ""} ${categoria.prefijo || ""}`,
        )
        .join(" ");

      const baseBusqueda = [
        grupo.nombre,
        grupo.descripcion,
        agentesGrupo,
        categoriasGrupo,
      ]
        .join(" ")
        .toLowerCase();

      return baseBusqueda.includes(texto);
    });
  }, [grupos, busqueda]);

  const gruposPaginados = useMemo(() => {
    const start = page * rowsPerPage;
    const end = start + rowsPerPage;

    return gruposFiltrados.slice(start, end);
  }, [gruposFiltrados, page, rowsPerPage]);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  const PaginacionGrupos = () => (
    <TablePagination
      component="div"
      count={gruposFiltrados.length}
      page={page}
      rowsPerPage={rowsPerPage}
      onPageChange={handleChangePage}
      onRowsPerPageChange={handleChangeRowsPerPage}
      rowsPerPageOptions={[4, 6, 10, 25]}
      labelRowsPerPage="Grupos por página"
      labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
      sx={{
        borderTop: "1px solid #e5e7eb",
        bgcolor: "#ffffff",
        ".MuiTablePagination-toolbar": {
          flexWrap: { xs: "wrap", sm: "nowrap" },
          justifyContent: { xs: "center", sm: "flex-end" },
          rowGap: 1,
        },
      }}
    />
  );

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={6}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box
        sx={{ pb: 1 }}
        mb={3}
        display="flex"
        flexDirection={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "center" }}
        gap={1.5}
      >
        <Box>
          <Typography
            variant="h5"
            fontWeight={900}
            sx={{ fontSize: { xs: 22, md: 26 } }}
          >
            Grupos de soporte
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Consulta grupos de atención, categorías asociadas y agentes
            responsables por área o especialidad.
          </Typography>
        </Box>

        <Chip
          label={`${grupos.length} grupos`}
          color="primary"
          variant="outlined"
          sx={{
            fontWeight: 800,
            width: { xs: "fit-content", sm: "auto" },
          }}
        />
      </Box>



      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {warning && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          {warning}
        </Alert>
      )}

      {ok && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {ok}
        </Alert>
      )}

      {puedeGestionar && (
        <Dialog open={crearAbierto} onClose={() => { if (!cargando) setCrearAbierto(false); }} fullWidth maxWidth="sm" aria-labelledby="nuevo-grupo-titulo" slotProps={{ paper: { sx: { borderRadius: 4, overflow: "hidden", boxShadow: "0 24px 80px rgba(15,23,42,.2)", m: { xs: 1.5, sm: 4 }, width: { xs: "calc(100% - 24px)", sm: "100%" }, maxHeight: "calc(100dvh - 32px)" } } }}>
          <Box component="form" onSubmit={crearGrupo} sx={{ display: "flex", flexDirection: "column", maxHeight: "inherit", minHeight: 0 }}>
            <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 3, bgcolor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, alignItems: "flex-start" }}>
                <Box sx={{ display: "flex", gap: 1.5 }}>
                  <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: "#e8f0ff", color: "#2563eb", display: { xs: "none", sm: "grid" }, placeItems: "center", flexShrink: 0 }}><GroupAddOutlinedIcon /></Box>
                  <Box><Typography id="nuevo-grupo-titulo" component="div" sx={{ fontSize: 20, fontWeight: 900, color: "#0f172a" }}>Nuevo grupo de soporte</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Organiza un equipo y define las categorías que atenderá.</Typography></Box>
                </Box>
                <IconButton aria-label="Cerrar nuevo grupo" disabled={cargando} onClick={() => setCrearAbierto(false)} size="small" sx={{ bgcolor: "white", border: "1px solid #e2e8f0", borderRadius: 2, flexShrink: 0 }}><CloseIcon /></IconButton>
              </Box>
            </DialogTitle>
            <DialogContent sx={{ px: { xs: 2, sm: 3 }, py: "28px !important", "& .MuiOutlinedInput-root": { borderRadius: 2.5 }, "& .MuiFormHelperText-root": { mx: 0.5, mt: 1 } }}>
              {error && <Alert severity="error" sx={{ mb: 2.5 }}>{error}</Alert>}
              <Stack spacing={2.5}>
                <Typography variant="overline" sx={{ color: "#64748b", fontWeight: 800, letterSpacing: 1.2 }}>Datos del grupo</Typography>
                <TextField autoFocus fullWidth size="small" label="Nombre del grupo" name="nombre" value={formulario.nombre} onChange={cambiarValor} required disabled={cargando} />
                <TextField fullWidth multiline minRows={3} size="small" label="Descripción" name="descripcion" value={formulario.descripcion} onChange={cambiarValor} disabled={cargando} />
                <Divider />
                <Box><Typography fontWeight={800}>Categorías de atención</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Una categoría puede ser atendida por varios grupos.</Typography></Box>
                <TextField select fullWidth size="small" label="Selecciona categorías" value={formulario.system_ids} onChange={cambiarCategorias} disabled={cargando || categoriasDisponibles.length === 0} helperText={categoriasDisponibles.length ? "Selecciona una o varias categorías para este equipo." : "No hay categorías activas disponibles."} slotProps={{ select: { multiple: true, renderValue: (ids) => `${ids.length} categoría${ids.length === 1 ? "" : "s"} seleccionada${ids.length === 1 ? "" : "s"}`, MenuProps: { PaperProps: { sx: { maxHeight: "min(320px, 45dvh)", overflowY: "auto", overscrollBehavior: "contain", maxWidth: "calc(100vw - 32px)", borderRadius: 3, mt: 1, "& .MuiMenuItem-root": { whiteSpace: "normal", overflowWrap: "anywhere" } } }, marginThreshold: 16 } } }}>
                  {categoriasDisponibles.map((categoria) => <MenuItem key={categoria.id} value={Number(categoria.id)}><Checkbox size="small" checked={formulario.system_ids.includes(Number(categoria.id))} />{categoria.nombre}{categoria.prefijo ? ` (${categoria.prefijo})` : ""}</MenuItem>)}
                </TextField>
                <Box sx={{ p: 2, borderRadius: 3, bgcolor: "#f8fafc", border: "1px solid #e2e8f0" }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Categorías seleccionadas ({formulario.system_ids.length})</Typography>
                  <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} sx={{ maxHeight: 160, overflowY: "auto" }}>
                    {formulario.system_ids.map((id) => <Chip key={id} size="small" color="primary" variant="outlined" disabled={cargando} label={categoriasDisponibles.find((item) => Number(item.id) === Number(id))?.nombre || `Categoría #${id}`} onDelete={() => setFormulario((prev) => ({ ...prev, system_ids: prev.system_ids.filter((item) => item !== id) }))} sx={{ borderRadius: 2, bgcolor: "white", maxWidth: "100%" }} />)}
                    {!formulario.system_ids.length && <Typography variant="body2" color="text.secondary">Selecciona al menos una categoría.</Typography>}
                  </Stack>
                </Box>
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2, gap: 1, bgcolor: "#f8fafc", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "flex-end", flexWrap: "wrap", "& .MuiButton-root": { minHeight: 44, px: 2.5, borderRadius: 2, textTransform: "none", fontWeight: 800 } }}>
              <Button variant="outlined" color="inherit" disabled={cargando} onClick={() => setCrearAbierto(false)}>Cancelar</Button>
              <Button type="submit" variant="contained" disabled={cargando} startIcon={cargando ? <CircularProgress size={16} color="inherit" /> : <AddIcon />} sx={{ boxShadow: "none" }}>{cargando ? "Creando..." : "Crear grupo"}</Button>
            </DialogActions>
          </Box>
        </Dialog>
      )}

        <Paper
          sx={{
            p: { xs: 1.5, sm: 2, md: 3 },
            borderRadius: 3,
            boxShadow: 1,
            border: "1px solid #e5e7eb",
          }}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", md: "center" }}
              spacing={1.5}
              sx={{ width: "100%", display: "flex", flexDirection: { xs: "column", md: "row" }, justifyContent: "space-between" }}
            >
              <Box>
                <Typography
                  fontWeight={900}
                  sx={{ fontSize: { xs: 18, md: 20 } }}
                >
                  Grupos registrados
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Mostrando {gruposFiltrados.length} resultado(s).
                </Typography>
              </Box>

              <Stack direction="row" spacing={1} alignItems="center" sx={{ ml: { md: "auto !important" }, flexShrink: 0 }}>
                {puedeGestionar && <Button variant="contained" startIcon={<AddIcon />} onClick={() => { setError(""); setCrearAbierto(true); }} sx={{ borderRadius: 2.5, textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", boxShadow: "none" }}>Nuevo grupo</Button>}
              </Stack>
            </Stack>

            <TextField
              fullWidth
              size="small"
              label="Buscar grupo"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              placeholder="Nombre, descripción, categoría, agente o correo"
            />

            {gruposFiltrados.length === 0 ? (
              <Box
                sx={{
                  py: 5,
                  textAlign: "center",
                  border: "1px dashed #cbd5e1",
                  borderRadius: 3,
                  bgcolor: "#f8fafc",
                  color: "text.secondary",
                }}
              >
                <Typography fontWeight={800}>
                  {grupos.length ? "No hay grupos que coincidan con la búsqueda." : "Aún no hay grupos de soporte."}
                </Typography>

                <Typography variant="body2" mt={0.5}>
                  {grupos.length ? "Limpia el buscador para ver todos los grupos." : "Crea tu primer grupo para organizar las categorías y los miembros de tu equipo."}
                </Typography>
              </Box>
            ) : (
              <>
                <TableContainer sx={{ display: { xs: "none", md: "block" }, border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
                  <Table sx={{ minWidth: 760 }}>
                    <TableHead sx={{ bgcolor: "#f8fafc", "& .MuiTableCell-root": { fontWeight: 800, color: "#475569" } }}>
                      <TableRow><TableCell>Grupo de soporte</TableCell><TableCell>Categorías</TableCell><TableCell align="center">Miembros</TableCell><TableCell align="right">Acciones</TableCell></TableRow>
                    </TableHead>
                    <TableBody>
                      {gruposPaginados.map((grupo) => <TableRow key={grupo.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                        <TableCell sx={{ maxWidth: 300, overflowWrap: "anywhere" }}>
                          <Typography fontWeight={800}>{grupo.nombre}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{grupo.descripcion || "Sin descripción"}</Typography>
                        </TableCell>
                        <TableCell sx={{ maxWidth: 360 }}>
                          <Stack direction="row" useFlexGap flexWrap="wrap" gap={0.75}>
                            {(grupo.systems || []).slice(0, 3).map((categoria) => <Chip key={categoria.id} label={categoria.nombre} size="small" variant="outlined" sx={{ borderRadius: 1.5, maxWidth: "100%" }} />)}
                            {grupo.systems?.length > 3 && <Chip size="small" color="primary" label={`+${grupo.systems.length - 3} más`} onClick={() => { setCategoriasGrupoId(grupo.id); setBusquedaCategoria(""); }} aria-label={`Ver todas las categorías de ${grupo.nombre}`} />}
                            {!grupo.systems?.length && <Typography variant="body2" color="text.secondary">Sin categorías</Typography>}
                          </Stack>
                        </TableCell>
                        <TableCell align="center"><Chip size="small" label={grupo.agents?.length || 0} sx={{ bgcolor: "#eff6ff", color: "#1d4ed8", fontWeight: 800 }} /></TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.75} justifyContent="flex-end">
                            <Tooltip title="Ver miembros"><IconButton aria-label={`Ver miembros de ${grupo.nombre}`} onClick={() => setMiembrosDialog({ id: grupo.id, gestionar: false })} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}><VisibilityOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                            {puedeGestionar && <>
                              <Tooltip title="Administrar miembros"><IconButton aria-label={`Administrar miembros de ${grupo.nombre}`} color="primary" onClick={() => { setError(""); setMiembrosDialog({ id: grupo.id, gestionar: true }); }} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}><GroupAddOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                              <Tooltip title="Editar grupo"><IconButton aria-label={`Editar ${grupo.nombre}`} color="primary" onClick={() => abrirEditarGrupo(grupo)} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                              <Tooltip title="Eliminar grupo"><span><IconButton aria-label={`Eliminar ${grupo.nombre}`} color="error" disabled={eliminandoId !== null} onClick={() => { setErrorEliminar(""); setGrupoEliminar(grupo); }} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2 }}><DeleteIcon fontSize="small" /></IconButton></span></Tooltip>
                            </>}
                          </Stack>
                        </TableCell>
                      </TableRow>)}
                    </TableBody>
                  </Table>
                </TableContainer>
                <Grid container spacing={{ xs: 2, md: 3 }} alignItems="stretch" sx={{ display: { xs: "flex", md: "none" } }}>
                  {gruposPaginados.map((grupo) => (
                    <Grid size={{ xs: 12, lg: 6 }} key={grupo.id}>
                      <Paper
                        sx={{
                          height: "100%",
                          p: { xs: 1.5, sm: 2, md: 2.5 },
                          borderRadius: 3,
                          boxShadow: "none",
                          border: "1px solid #e5e7eb",
                          borderTop: "4px solid #2563eb",
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                          overflow: "hidden",
                          bgcolor: "#ffffff",
                        }}
                      >
                        <Box>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="flex-start"
                            spacing={1.5}
                            mb={1}
                          >
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                              <Stack
                                direction="row"
                                spacing={0.8}
                                alignItems="center"
                              >
                                <Typography
                                  fontWeight={900}
                                  sx={{
                                    minWidth: 0,
                                    fontSize: { xs: 17, md: 18 },
                                    lineHeight: 1.25,
                                    wordBreak: "break-word",
                                  }}
                                >
                                  {grupo.nombre}
                                </Typography>

                                {puedeGestionar && (
                                  <Tooltip title="Eliminar grupo" arrow>
                                    <span><IconButton size="small" color="error" aria-label={`Eliminar ${grupo.nombre}`} disabled={eliminandoId !== null} onClick={() => { setErrorEliminar(""); setGrupoEliminar(grupo); }}><DeleteIcon fontSize="small" /></IconButton></span>
                                  </Tooltip>
                                )}
                                {puedeGestionar && (
                                  <Tooltip title="Editar grupo" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => abrirEditarGrupo(grupo)}
                                      sx={{
                                        width: 30,
                                        height: 30,
                                        flexShrink: 0,
                                        border: "1px solid #dbe2ea",
                                        borderRadius: 1.5,
                                        color: "#2563eb",
                                        bgcolor: "#ffffff",
                                        "&:hover": {
                                          bgcolor: "#eff6ff",
                                        },
                                      }}
                                    >
                                      <EditOutlinedIcon sx={{ fontSize: 17 }} />
                                    </IconButton>
                                  </Tooltip>
                                )}
                              </Stack>
                            </Box>

                            <Stack
                              direction="row"
                              spacing={0.8}
                              sx={{
                                flexShrink: 0,
                                flexWrap: "wrap",
                                justifyContent: "flex-end",
                                rowGap: 0.8,
                              }}
                            >
                              <Chip
                                size="small"
                                label={`${grupo.systems?.length || 0} categoría(s)`}
                                variant="outlined"
                                color="secondary"
                                sx={{ fontWeight: 800 }}
                              />

                              <Chip
                                size="small"
                                label={`${grupo.agents?.length || 0} miembros`}
                                color="primary"
                                sx={{ fontWeight: 800 }}
                              />
                            </Stack>
                          </Stack>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              lineHeight: 1.55,
                              display: "-webkit-box",
                              WebkitLineClamp: { xs: 2, md: 3 },
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {grupo.descripcion || "Sin descripción"}
                          </Typography>
                        </Box>

                        <Divider />

                        <Box>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            spacing={1}
                            sx={{ mb: 1 }}
                          >
                            <Typography fontWeight={900} sx={{ fontSize: 14 }}>
                              Categorías asignadas
                            </Typography>

                            <Chip
                              size="small"
                              label={`${grupo.systems?.length || 0} categoría(s)`}
                              variant="outlined"
                              color={
                                grupo.systems?.length > 0
                                  ? "secondary"
                                  : "default"
                              }
                              sx={{
                                fontWeight: 800,
                                flexShrink: 0,
                              }}
                            />
                          </Stack>

                          {grupo.systems && grupo.systems.length > 0 ? (
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{
                                flexWrap: "wrap",
                                rowGap: 1,
                              }}
                            >
                              {grupo.systems.slice(0, 3).map((categoria) => (
                                <Chip
                                  key={categoria.id}
                                  label={
                                    categoria.nombre || "Categoría sin nombre"
                                  }
                                  size="small"
                                  variant="outlined"
                                  sx={{
                                    fontWeight: 700,
                                    maxWidth: "100%",
                                  }}
                                />
                              ))}
                              {grupo.systems.length > 3 && <Chip size="small" color="primary" label={`+${grupo.systems.length - 3} más`} onClick={() => { setCategoriasGrupoId(grupo.id); setBusquedaCategoria(""); }} aria-label={`Ver todas las categorías de ${grupo.nombre}`} />}
                            </Stack>
                          ) : (
                            <Box
                              sx={{
                                border: "1px dashed #cbd5e1",
                                borderRadius: 2.5,
                                bgcolor: "#f8fafc",
                                p: 1.5,
                                textAlign: "center",
                              }}
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Este grupo no tiene categorías asignadas.
                              </Typography>
                            </Box>
                          )}
                        </Box>

                        <Divider />

                        {puedeGestionar && (
                          <>
                            <Box>
                              <Typography
                                fontWeight={900}
                                mb={1.2}
                                sx={{ fontSize: 14 }}
                              >
                                Agregar miembro
                              </Typography>

                              <Grid container spacing={1.5} alignItems="center">
                                <Grid size={{ xs: 12, md: 8 }}>
                                  <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Selecciona un miembro"
                                    value={agenteSeleccionado[grupo.id] || ""}
                                    onChange={(e) =>
                                      cambiarAgenteGrupo(
                                        grupo.id,
                                        e.target.value,
                                      )
                                    }
                                    disabled={miembros.length === 0}
                                  >
                                    <MenuItem value="">
                                      Selecciona un miembro
                                    </MenuItem>

                                    {miembros.map((miembro) => (
                                      <MenuItem
                                        key={miembro.id}
                                        value={miembro.id}
                                      >
                                        {nombreAgente(miembro)}
                                        {normalizarRol(miembro.role) ===
                                        "supervisor"
                                          ? " (Supervisor)"
                                          : " (Agente)"}
                                      </MenuItem>
                                    ))}
                                  </TextField>
                                </Grid>

                                <Grid size={{ xs: 12, md: 4 }}>
                                  <Button
                                    fullWidth
                                    variant="outlined"
                                    onClick={() => agregarAgente(grupo.id)}
                                    disabled={miembros.length === 0}
                                    sx={{
                                      borderRadius: 2,
                                      textTransform: "none",
                                      fontWeight: 800,
                                      minHeight: 40,
                                    }}
                                  >
                                    Agregar
                                  </Button>
                                </Grid>
                              </Grid>
                            </Box>

                            <Divider />
                          </>
                        )}

                        <Box sx={{ flex: 1, minHeight: 0 }}>
                          <Typography
                            fontWeight={900}
                            mb={1}
                            sx={{ fontSize: 14 }}
                          >
                            Miembros del grupo
                          </Typography>

                          {grupo.agents && grupo.agents.length > 0 ? (
                            <Stack
                              spacing={1}
                              sx={{
                                maxHeight: { xs: 260, md: 310 },
                                overflowY: "auto",
                                pr: 0.3,
                              }}
                            >
                              {grupo.agents.map((agente) => (
                                <Box
                                  key={agente.id}
                                  sx={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 1.2,
                                    border: "1px solid #e5e7eb",
                                    borderRadius: 2.5,
                                    p: 1.2,
                                    bgcolor: "#f8fafc",
                                  }}
                                >
                                  <Stack
                                    direction="row"
                                    spacing={1.2}
                                    alignItems="center"
                                    sx={{ minWidth: 0, flex: 1 }}
                                  >
                                    <Box
                                      sx={{
                                        width: 34,
                                        height: 34,
                                        borderRadius: "50%",
                                        bgcolor: "#dbeafe",
                                        color: "#1d4ed8",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontWeight: 900,
                                        flexShrink: 0,
                                      }}
                                    >
                                      {inicialAgente(agente)}
                                    </Box>

                                    <Box sx={{ minWidth: 0 }}>
                                      <Typography
                                        variant="body2"
                                        fontWeight={800}
                                        sx={{
                                          wordBreak: "break-word",
                                          lineHeight: 1.3,
                                        }}
                                      >
                                        {nombreAgente(agente)}
                                      </Typography>

                                      {agente.email && (
                                        <Typography
                                          variant="caption"
                                          color="text.secondary"
                                          noWrap
                                          display="block"
                                        >
                                          {agente.email}
                                        </Typography>
                                      )}
                                    </Box>
                                  </Stack>

                                  {puedeGestionar && (
                                    <Tooltip title="Quitar agente" arrow>
                                      <IconButton
                                        size="small"
                                        color="error"
                                        onClick={() =>
                                          quitarAgente(grupo.id, agente.id)
                                        }
                                        sx={{
                                          width: 36,
                                          height: 36,
                                          border: "1px solid #fecaca",
                                          bgcolor: "#fef2f2",
                                          flexShrink: 0,
                                          "&:hover": {
                                            bgcolor: "#fee2e2",
                                          },
                                        }}
                                      >
                                        <DeleteIcon fontSize="small" />
                                      </IconButton>
                                    </Tooltip>
                                  )}
                                </Box>
                              ))}
                            </Stack>
                          ) : (
                            <Box
                              sx={{
                                border: "1px dashed #cbd5e1",
                                borderRadius: 2.5,
                                bgcolor: "#f8fafc",
                                p: 2,
                                textAlign: "center",
                              }}
                            >
                              <Typography
                                variant="body2"
                                color="text.secondary"
                              >
                                Este grupo no tiene miembros asignados.
                              </Typography>
                            </Box>
                          )}
                        </Box>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>

                <Paper
                  sx={{
                    borderRadius: 2,
                    border: "1px solid #e5e7eb",
                    overflow: "hidden",
                    boxShadow: "none",
                  }}
                >
                  <PaginacionGrupos />
                </Paper>
              </>
            )}
          </Stack>
        </Paper>


      <Dialog open={categoriasGrupoId !== null} onClose={() => setCategoriasGrupoId(null)} fullWidth maxWidth="sm" aria-labelledby="categorias-grupo-titulo" slotProps={{ paper: { sx: { borderRadius: 4 } } }}>
        <DialogTitle id="categorias-grupo-titulo">Categorías del grupo<Typography variant="body2" color="text.secondary">{grupoCategorias?.nombre} ? {grupoCategorias?.systems?.length || 0} categorías</Typography></DialogTitle>
        <DialogContent dividers>
          <TextField fullWidth size="small" label="Buscar categoría" value={busquedaCategoria} onChange={(event) => setBusquedaCategoria(event.target.value)} sx={{ mb: 2 }} />
          <Stack spacing={1}>
            {(grupoCategorias?.systems || []).filter((categoria) => normalizarTexto(`${categoria.nombre} ${categoria.prefijo || ""}`).includes(normalizarTexto(busquedaCategoria))).map((categoria) => <Box key={categoria.id} sx={{ p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2 }}><Typography fontWeight={700}>{categoria.nombre}</Typography>{categoria.prefijo && <Typography variant="caption" color="text.secondary">{categoria.prefijo}</Typography>}</Box>)}
            {!(grupoCategorias?.systems || []).some((categoria) => normalizarTexto(`${categoria.nombre} ${categoria.prefijo || ""}`).includes(normalizarTexto(busquedaCategoria))) && <Typography color="text.secondary">No hay categorías que coincidan.</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setCategoriasGrupoId(null)}>Cerrar</Button></DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(grupoEliminar)}
        onClose={() => { if (eliminandoId === null) setGrupoEliminar(null); }}
        fullWidth maxWidth="xs"
        aria-labelledby="eliminar-grupo-titulo"
        aria-describedby="eliminar-grupo-descripcion"
        slotProps={{ paper: { sx: { borderRadius: 4, overflow: "hidden", border: "1px solid #fee2e2", boxShadow: "0 28px 90px rgba(15,23,42,.24)", m: 2 } }, backdrop: { sx: { backdropFilter: "blur(5px)", bgcolor: "rgba(15,23,42,.45)" } } }}
      >
        <Box sx={{ height: 5, background: "linear-gradient(90deg, #fca5a5, #dc2626)" }} />
        <Box sx={{ pt: 3.5, display: "flex", justifyContent: "center" }}>
          <Box sx={{ width: 72, height: 72, display: "grid", placeItems: "center", borderRadius: "50%", bgcolor: "#fef2f2", color: "#dc2626", border: "1px solid #fecaca", boxShadow: "0 0 0 8px #fff7f7" }}><DeleteIcon sx={{ fontSize: 34 }} /></Box>
        </Box>
        <DialogTitle id="eliminar-grupo-titulo" sx={{ textAlign: "center", pt: 3, pb: 1, fontWeight: 900, fontSize: 24, color: "#0f172a" }}>¿Estás seguro?</DialogTitle>
        <DialogContent sx={{ px: 3, textAlign: "center" }}>
          <Typography id="eliminar-grupo-descripcion" color="text.secondary" sx={{ lineHeight: 1.7 }}>Vas a eliminar el grupo de soporte:</Typography>
          <Typography sx={{ mt: 1.5, p: 1.5, borderRadius: 2.5, bgcolor: "#f8fafc", border: "1px solid #e2e8f0", fontWeight: 800, overflowWrap: "anywhere" }}>{grupoEliminar?.nombre}</Typography>
          <Typography variant="body2" sx={{ mt: 2, color: "#b91c1c" }}>Esta acción no se puede deshacer.</Typography>
          {errorEliminar && <Alert severity="error" sx={{ mt: 2, textAlign: "left" }}>{errorEliminar}</Alert>}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 1, gap: 1, "& .MuiButton-root": { flex: 1, m: 0, minHeight: 46, borderRadius: 2.5, textTransform: "none", fontWeight: 800 } }}>
          <Button autoFocus variant="outlined" color="inherit" disabled={eliminandoId !== null} onClick={() => setGrupoEliminar(null)} sx={{ borderColor: "#e2e8f0" }}>Cancelar</Button>
          <Button variant="contained" color="error" disabled={eliminandoId !== null} onClick={() => grupoEliminar && eliminarGrupo(grupoEliminar)} startIcon={eliminandoId !== null ? <CircularProgress size={17} color="inherit" /> : <DeleteIcon />} sx={{ bgcolor: "#dc2626", boxShadow: "0 6px 16px rgba(220,38,38,.2)", "&:hover": { bgcolor: "#b91c1c" } }}>{eliminandoId !== null ? "Eliminando…" : "Sí, eliminar"}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(miembrosDialog)} onClose={() => setMiembrosDialog(null)} fullWidth maxWidth="sm" aria-labelledby="miembros-titulo" slotProps={{ paper: { sx: { borderRadius: 4 } } }}>
        <DialogTitle id="miembros-titulo">{miembrosDialog?.gestionar ? "Administrar miembros" : "Miembros del grupo"}<Typography variant="body2" color="text.secondary">{grupoMiembros?.nombre}</Typography></DialogTitle>
        <DialogContent dividers>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {ok && <Alert severity="success" sx={{ mb: 2 }}>{ok}</Alert>}
          {miembrosDialog?.gestionar && puedeGestionar && grupoMiembros && <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mb: 3 }}>
            <TextField select fullWidth size="small" label="Selecciona un miembro" value={agenteSeleccionado[grupoMiembros.id] || ""} onChange={(event) => cambiarAgenteGrupo(grupoMiembros.id, event.target.value)}>
              <MenuItem value="">Selecciona un miembro</MenuItem>
              {miembros.filter((miembro) => !(grupoMiembros.agents || []).some((agente) => Number(agente.id) === Number(miembro.id))).map((miembro) => <MenuItem key={miembro.id} value={miembro.id}>{nombreAgente(miembro)}</MenuItem>)}
            </TextField>
            <Button variant="contained" onClick={() => agregarAgente(grupoMiembros.id)} disabled={!agenteSeleccionado[grupoMiembros.id]} sx={{ borderRadius: 2, px: 3 }}>Agregar</Button>
          </Stack>}
          <Stack spacing={1}>
            {(grupoMiembros?.agents || []).map((agente) => <Stack key={agente.id} direction="row" spacing={1.5} alignItems="center" sx={{ p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 2.5 }}>
              <Box sx={{ width: 38, height: 38, flexShrink: 0, borderRadius: "50%", bgcolor: "#eff6ff", color: "#1d4ed8", display: "grid", placeItems: "center", fontWeight: 800 }}>{inicialAgente(agente)}</Box>
              <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontWeight={700}>{nombreAgente(agente)}</Typography><Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>{agente.email}</Typography></Box>
              {miembrosDialog?.gestionar && puedeGestionar && <Tooltip title="Quitar miembro"><IconButton aria-label={`Quitar a ${nombreAgente(agente)}`} color="error" onClick={() => quitarAgente(grupoMiembros.id, agente.id)}><DeleteIcon fontSize="small" /></IconButton></Tooltip>}
            </Stack>)}
            {!grupoMiembros?.agents?.length && <Typography color="text.secondary" sx={{ py: 3, textAlign: "center" }}>Este grupo todavía no tiene miembros.</Typography>}
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setMiembrosDialog(null)}>Cerrar</Button></DialogActions>
      </Dialog>

      <Dialog
        open={modalEditarAbierto}
        onClose={cerrarEditarGrupo}
        fullWidth
        maxWidth="sm"
        aria-labelledby="editar-grupo-titulo"
        slotProps={{ paper: { sx: { borderRadius: 4, overflow: "hidden", boxShadow: "0 24px 80px rgba(15,23,42,.2)", m: { xs: 1.5, sm: 4 }, width: { xs: "calc(100% - 24px)", sm: "100%" } } } }}
      >
        <Box component="form" onSubmit={guardarEdicionGrupo} sx={{ display: "flex", flexDirection: "column", maxHeight: "inherit", minHeight: 0 }}>
          <DialogTitle
            sx={{
              px: { xs: 2, sm: 3 },
              py: 3,
              bgcolor: "#f8fafc",
              borderBottom: "1px solid #e5e7eb",
            }}
          >
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={2}
            >
              <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
                <Box sx={{ width: 44, height: 44, borderRadius: 3, bgcolor: "#e8f0ff", color: "#2563eb", display: { xs: "none", sm: "grid" }, placeItems: "center", flexShrink: 0 }}><EditOutlinedIcon /></Box>
                <Box>
                <Typography
                  id="editar-grupo-titulo"
                  component="div"
                  sx={{
                    color: "#0f172a",
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  Editar grupo de soporte
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.25 }}
                >
                  Modifica el nombre, descripción o categorías asignadas al
                  grupo.
                </Typography>
                </Box>
              </Box>

              <IconButton
                onClick={cerrarEditarGrupo}
                disabled={guardandoEdicion}
                size="small"
                aria-label="Cerrar edición de grupo"
                sx={{ bgcolor: "white", border: "1px solid #e2e8f0", borderRadius: 2, flexShrink: 0 }}
              >
                <CloseIcon />
              </IconButton>
            </Stack>
          </DialogTitle>

          <DialogContent
            sx={{
              px: { xs: 2, sm: 3 },
              py: "28px !important",
              "& .MuiOutlinedInput-root": { borderRadius: 2.5, bgcolor: "#fff" },
              "& .MuiFormHelperText-root": { mx: 0.5, mt: 1 },
            }}
          >
            {errorEdicion && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {errorEdicion}
              </Alert>
            )}

            <Stack spacing={2.5}>
              <Typography variant="overline" sx={{ color: "#64748b", fontWeight: 800, letterSpacing: 1.2 }}>Datos del grupo</Typography>
              <TextField
                fullWidth
                required
                size="small"
                autoFocus
                label="Nombre del grupo"
                name="nombre"
                value={formularioEdicion.nombre}
                onChange={cambiarValorEdicion}
                disabled={guardandoEdicion}
              />

              <TextField
                fullWidth
                multiline
                minRows={3}
                size="small"
                label="Descripción"
                name="descripcion"
                value={formularioEdicion.descripcion}
                onChange={cambiarValorEdicion}
                disabled={guardandoEdicion}
              />

              <Divider sx={{ my: 0.5 }} />
              <Box>
                <Typography fontWeight={800}>Categorías de atención</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>Elige las categorías que atenderá este equipo.</Typography>
              </Box>
              <TextField
                select
                fullWidth
                size="small"
                label="Categorías asignadas"
                value={
                  Array.isArray(formularioEdicion.system_ids)
                    ? formularioEdicion.system_ids
                    : []
                }
                onChange={(event) => {
                  const value = event.target.value;
                  const ids = (Array.isArray(value) ? value : String(value).split(",")).map(Number).filter((id) => Number.isInteger(id) && id > 0);
                  setFormularioEdicion((prev) => ({ ...prev, system_ids: ids }));
                  setErrorEdicion("");
                }}
                disabled={
                  guardandoEdicion || categoriasParaEdicion.length === 0
                }
                slotProps={{ select: {
                  multiple: true,
                  renderValue: (seleccionadas) => `${seleccionadas.length} categoría${seleccionadas.length === 1 ? "" : "s"} seleccionada${seleccionadas.length === 1 ? "" : "s"}`,
                  MenuProps: {
                    marginThreshold: 16,
                    slotProps: {
                      paper: {
                        sx: {
                          maxHeight: "min(320px, 45dvh)",
                          overflowY: "auto",
                          overflowX: "hidden",
                          overscrollBehavior: "contain",
                          maxWidth: "calc(100vw - 32px)",
                          borderRadius: 3,
                          mt: 1,
                          "& .MuiMenuItem-root": {
                            whiteSpace: "normal",
                            overflowWrap: "anywhere",
                          },
                        },
                      },
                    },
                  },
                } }}
                helperText="Puedes conservar, agregar o quitar categorías asignadas a este grupo."
              >
                {categoriasParaEdicion.map((categoria) => {
                  const categoriaId = Number(categoria.id);
                  const seleccionada = formularioEdicion.system_ids
                    .map((id) => Number(id))
                    .includes(categoriaId);

                  return (
                    <MenuItem
                      key={categoria.id}
                      value={categoriaId}
                    >
                      <Checkbox
                        size="small"
                        checked={seleccionada}
                        tabIndex={-1}
                        disableRipple
                        sx={{ mr: 1 }}
                      />

                      {categoria.nombre}
                      {categoria.prefijo ? ` (${categoria.prefijo})` : ""}
                    </MenuItem>
                  );
                })}
              </TextField>
              <Box sx={{ p: 2, borderRadius: 3, bgcolor: "#f8fafc", border: "1px solid #e2e8f0" }}>
                <Typography variant="subtitle2" sx={{ mb: 1 }}>Categorías seleccionadas ({formularioEdicion.system_ids.length})</Typography>
                <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} sx={{ maxHeight: 180, overflowY: "auto", pr: 0.5 }}>
                  {formularioEdicion.system_ids.map((id) => <Chip sx={{ borderRadius: 2, bgcolor: "white", maxWidth: "100%", fontWeight: 600 }} key={id} color="primary" variant="outlined" disabled={guardandoEdicion} label={categoriasParaEdicion.find((item) => Number(item.id) === Number(id))?.nombre || `Categoría #${id}`} onDelete={() => alternarCategoriaEdicion(id)} />)}
                  {!formularioEdicion.system_ids.length && <Typography variant="body2" color="text.secondary">Selecciona al menos una categoría.</Typography>}
                </Stack>
              </Box>
            </Stack>
          </DialogContent>

          <Divider />

          <DialogActions
            sx={{
              px: { xs: 2, sm: 3 },
              py: 2,
              gap: 1,
              bgcolor: "#f8fafc",
              display: "flex",
              justifyContent: "flex-end",
              flexWrap: "wrap",
              "& .MuiButton-root": { minHeight: 44, px: 2.5 },
            }}
          >
            <Button
              type="button"
              variant="outlined"
              color="inherit"
              onClick={cerrarEditarGrupo}
              disabled={guardandoEdicion}
              sx={{
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 800,
              }}
            >
              Cancelar
            </Button>

            <Button
              type="submit"
              variant="contained"
              disabled={guardandoEdicion}
              startIcon={guardandoEdicion ? <CircularProgress size={16} color="inherit" /> : <EditOutlinedIcon fontSize="small" />}
              sx={{
                minWidth: 150,
                borderRadius: 2,
                textTransform: "none",
                fontWeight: 900,
                boxShadow: "none",
              }}
            >
              {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </Box>
  );
}

export default GruposSoporte;
