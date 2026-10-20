import { useEffect, useMemo, useState } from "react";
import axiosCliente from "../../../services/axiosCliente";

import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogActions,
  DialogContent,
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
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const headCell = {
  fontWeight: 900,
  color: "#334155",
  whiteSpace: "nowrap",
  bgcolor: "#f8fafc",
  borderBottom: "1px solid #e5e7eb",
};

const bodyCell = {
  verticalAlign: "middle",
  wordBreak: "break-word",
  overflowWrap: "anywhere",
};

function Secciones() {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [categoriaFiltro, setCategoriaFiltro] = useState("");
  const [sistemas, setSistemas] = useState([]);
  const [secciones, setSecciones] = useState([]);

  const [formulario, setFormulario] = useState({
    nombre: "",
    system_id: "",
  });

  const [modoEdicion, setModoEdicion] = useState(false);
  const [seccionEditandoId, setSeccionEditandoId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    obtenerDatos();
  }, []);

  useEffect(() => {
    setPage(0);
  }, [secciones.length, rowsPerPage]);

  const normalizar = (res) => res?.data?.data || res?.data || [];

  const obtenerDatos = async () => {
    try {
      setLoading(true);
      setError("");

      const [resSistemas, resSecciones] = await Promise.all([
        axiosCliente.get("/systems"),
        axiosCliente.get("/ticket-categories"),
      ]);

      const sistemasActivos = normalizar(resSistemas)
        .filter((sistema) => Number(sistema.estado) === 1)
        .sort((a, b) => Number(a.orden || 999) - Number(b.orden || 999));

      setSistemas(sistemasActivos);

      setSecciones(
        normalizar(resSecciones)
          .filter((seccion) => Number(seccion.estado) === 1)
          .filter((seccion) =>
            sistemasActivos.some(
              (sistema) => String(sistema.id) === String(seccion.system_id),
            ),
          ),
      );
    } catch (err) {
      console.error("ERROR SECCIONES:", err.response?.data || err);
      setError("No se pudieron cargar las secciones.");
    } finally {
      setLoading(false);
    }
  };

  const seccionesFiltradas = secciones.filter((item) => {
    const categoria = sistemas.find((sistema) => String(sistema.id) === String(item.system_id));
    return (!categoriaFiltro || String(item.system_id) === categoriaFiltro) &&
      `${item.nombre} ${categoria?.nombre || ""}`.toLocaleLowerCase("es").includes(busqueda.trim().toLocaleLowerCase("es"));
  });
  const seccionesPaginadas = useMemo(() => {
    const start = page * rowsPerPage;
    const end = start + rowsPerPage;

    return seccionesFiltradas.slice(start, end);
  }, [seccionesFiltradas, page, rowsPerPage]);

  const cambiarValor = (e) => {
    setFormulario((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const limpiarFormulario = () => {
    setFormulario({
      nombre: "",
      system_id: "",
    });

    setModoEdicion(false);
    setSeccionEditandoId(null);
    setError("");
    setOk("");
  };

  const guardarSeccion = async (e) => {
    e.preventDefault();

    setError("");
    setOk("");
    setCargando(true);

    try {
      const payload = {
        nombre: formulario.nombre.trim(),
        system_id: formulario.system_id,
        estado: 1,
      };

      if (modoEdicion && seccionEditandoId) {
        await axiosCliente.put(
          `/ticket-categories/${seccionEditandoId}`,
          payload,
        );

        setOk("Sección actualizada correctamente.");
      } else {
        await axiosCliente.post("/ticket-categories", payload);

        setOk("Sección creada correctamente.");
      }

      setModalAbierto(false);
      setFormulario({ nombre: "", system_id: "" });
      setModoEdicion(false);
      setSeccionEditandoId(null);
      obtenerDatos();
    } catch (err) {
      console.error("ERROR GUARDAR SECCIÓN:", err.response?.data || err);

      const errores = err.response?.data?.errors;

      if (errores) {
        setError(Object.values(errores).flat().join(" "));
      } else {
        setError(
          err.response?.data?.message || "No se pudo guardar la sección.",
        );
      }
    } finally {
      setCargando(false);
    }
  };

  const prepararEdicion = (seccion) => {
    setModoEdicion(true);
    setSeccionEditandoId(seccion.id);
    setError("");
    setOk("");

    setFormulario({
      nombre: seccion.nombre || "",
      system_id: seccion.system_id || "",
    });

    setModalAbierto(true);
  };

  const eliminarSeccion = async (id) => {
    const confirmar = window.confirm(
      "¿Seguro que deseas eliminar esta sección?",
    );

    if (!confirmar) return;

    try {
      setError("");
      setOk("");

      await axiosCliente.delete(`/ticket-categories/${id}`);

      setOk("Sección eliminada correctamente.");
      obtenerDatos();
    } catch (err) {
      console.error("ERROR ELIMINAR SECCIÓN:", err.response?.data || err);

      setError(
        err.response?.data?.message || "No se pudo eliminar la sección.",
      );
    }
  };

  const obtenerNombreSistema = (systemId) => {
    const sistema = sistemas.find(
      (item) => String(item.id) === String(systemId),
    );

    return sistema?.nombre ?? "Sin categoría";
  };

  const obtenerPrefijoSistema = (systemId) => {
    const sistema = sistemas.find(
      (item) => String(item.id) === String(systemId),
    );

    return sistema?.prefijo ?? "TCK";
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(Number(event.target.value));
    setPage(0);
  };

  const EstadoChip = ({ estado }) => (
    <Chip
      size="small"
      label={Number(estado) === 1 ? "Activo" : "Inactivo"}
      color={Number(estado) === 1 ? "success" : "default"}
      sx={{
        fontWeight: 800,
        borderRadius: 2,
      }}
    />
  );

  const PrefijoChip = ({ systemId }) => (
    <Chip
      size="small"
      label={obtenerPrefijoSistema(systemId)}
      sx={{
        fontWeight: 900,
        borderRadius: 2,
        bgcolor: "#eff6ff",
        color: "#1d4ed8",
      }}
    />
  );

  const AccionesSeccion = ({ seccion, mobile = false }) => (
    <Stack
      direction="row"
      spacing={0.5}
      justifyContent={mobile ? "flex-end" : "center"}
      alignItems="center"
    >
      <Tooltip title="Editar sección" arrow>
        <span>
          <IconButton
            size="small"
            onClick={() => prepararEdicion(seccion)}
            sx={{
              width: 34,
              height: 34,
              border: "1px solid #dbe2ea",
              borderRadius: 1.5,
              color: "#2563eb",
              bgcolor: "#ffffff",
              "&:hover": {
                bgcolor: "#eff6ff",
              },
            }}
          >
            <EditIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>

      <Tooltip title="Eliminar sección" arrow>
        <span>
          <IconButton
            size="small"
            onClick={() => eliminarSeccion(seccion.id)}
            sx={{
              width: 34,
              height: 34,
              border: "1px solid #fecaca",
              borderRadius: 1.5,
              color: "#dc2626",
              bgcolor: "#ffffff",
              "&:hover": {
                bgcolor: "#fef2f2",
              },
            }}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );

  const PaginacionSecciones = () => (
    <TablePagination
      component="div"
      count={seccionesFiltradas.length}
      page={page}
      rowsPerPage={rowsPerPage}
      onPageChange={handleChangePage}
      onRowsPerPageChange={handleChangeRowsPerPage}
      rowsPerPageOptions={[5, 10, 25]}
      labelRowsPerPage="Filas por página"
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
            Secciones
          </Typography>

          <Typography variant="body2" color="text.secondary">
            Organiza la clasificación de tus tickets: crea secciones, vincúlalas a una categoría y actualízalas desde un solo lugar.
          </Typography>
        </Box>

        <Chip
          label={`${secciones.length} secciones`}
          color="primary"
          variant="outlined"
          sx={{
            fontWeight: 800,
            width: { xs: "fit-content", sm: "auto" },
          }}
        />
      </Box>


      {!modalAbierto && error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {ok && <Alert severity="success" sx={{ mb: 2 }}>{ok}</Alert>}
      <Dialog open={modalAbierto} onClose={() => { if (!cargando) { setModalAbierto(false); limpiarFormulario(); } }} fullWidth maxWidth="sm" aria-labelledby="seccion-modal-titulo" slotProps={{ paper: { sx: { borderRadius: 4, overflow: "hidden", boxShadow: "0 24px 80px rgba(15,23,42,.2)", m: { xs: 1.5, sm: 4 }, width: { xs: "calc(100% - 24px)", sm: "100%" } } } }}>
        <Box component="form" onSubmit={guardarSeccion} sx={{ display: "flex", flexDirection: "column", maxHeight: "inherit", minHeight: 0 }}>
          <DialogTitle sx={{ px: { xs: 2, sm: 3 }, py: 3, bgcolor: "#f8fafc", borderBottom: "1px solid #e2e8f0" }}>
            <Box sx={{ display: "flex", gap: 2, justifyContent: "space-between", alignItems: "flex-start" }}>
              <Box sx={{ display: "flex", gap: 1.5, alignItems: "flex-start" }}>
                <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 3, bgcolor: "#e8f0ff", color: "#2563eb", display: { xs: "none", sm: "grid" }, placeItems: "center" }}>{modoEdicion ? <EditIcon /> : <AddIcon />}</Box>
                <Box>
                  <Typography component="div" id="seccion-modal-titulo" sx={{ fontSize: 20, fontWeight: 900, color: "#0f172a" }}>{modoEdicion ? "Editar sección" : "Nueva sección"}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{modoEdicion ? "Actualiza el nombre y la categoría de esta sección." : "Agrega una sección para organizar los tickets de una categoría."}</Typography>
                </Box>
              </Box>
              <IconButton aria-label="Cerrar formulario de sección" disabled={cargando} onClick={() => { setModalAbierto(false); limpiarFormulario(); }} size="small" sx={{ bgcolor: "white", border: "1px solid #e2e8f0", borderRadius: 2, flexShrink: 0 }}><CloseIcon /></IconButton>
            </Box>
          </DialogTitle>
          <DialogContent sx={{ px: { xs: 2, sm: 3 }, py: "28px !important", "& .MuiOutlinedInput-root": { borderRadius: 2.5 }, "& .MuiFormHelperText-root": { mx: 0.5, mt: 1 } }}>
            {error && <Alert severity="error" sx={{ mb: 2.5 }}>{error}</Alert>}
            <Stack spacing={2.5}>
              <Typography variant="overline" sx={{ color: "#64748b", fontWeight: 800, letterSpacing: 1.2 }}>Datos de la sección</Typography>
              <TextField select fullWidth size="small" label="Categoría" name="system_id" value={formulario.system_id} onChange={cambiarValor} required disabled={cargando} helperText="Selecciona la categoría a la que pertenecerá esta sección.">
                {sistemas.map((sistema) => <MenuItem key={sistema.id} value={sistema.id}>{sistema.nombre}</MenuItem>)}
              </TextField>
              <TextField autoFocus fullWidth size="small" label="Nombre de la sección" name="nombre" value={formulario.nombre} onChange={cambiarValor} required disabled={cargando} placeholder="Ej. Accesos y usuarios" helperText="Usa un nombre claro para identificar el tipo de solicitud." />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2, gap: 1, borderTop: "1px solid #e2e8f0", bgcolor: "#f8fafc", display: "flex", justifyContent: "flex-end", flexWrap: "wrap", "& .MuiButton-root": { minHeight: 44, px: 2.5, borderRadius: 2, textTransform: "none", fontWeight: 800 } }}>
            <Button type="button" variant="outlined" color="inherit" disabled={cargando} onClick={() => { setModalAbierto(false); limpiarFormulario(); }}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={cargando} startIcon={cargando ? <CircularProgress size={16} color="inherit" /> : modoEdicion ? <EditIcon fontSize="small" /> : <AddIcon />} sx={{ boxShadow: "none" }}>{cargando ? "Guardando..." : modoEdicion ? "Guardar cambios" : "Crear sección"}</Button>
          </DialogActions>
        </Box>
      </Dialog>

      <Paper
        sx={{
          p: { xs: 1.5, sm: 2, md: 3 },
          borderRadius: 3,
          boxShadow: 1,
          border: "1px solid #e5e7eb",
        }}
      >
        <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} spacing={2} sx={{ mb: 3, width: "100%", display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "space-between" }}>
          <Box><Typography fontWeight={800} sx={{ fontSize: 20 }}>Secciones registradas</Typography><Typography variant="body2" color="text.secondary">Consulta y organiza las secciones de tus categorías.</Typography></Box>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => { limpiarFormulario(); setModalAbierto(true); }} sx={{ ml: { sm: "auto !important" }, flexShrink: 0, borderRadius: 2.5, textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", boxShadow: "none" }}>Nueva sección</Button>
        </Stack>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mb: 3 }}>
          <TextField fullWidth size="small" label="Buscar sección o categoría" value={busqueda} onChange={(event) => { setBusqueda(event.target.value); setPage(0); }} />
          <TextField select fullWidth size="small" label="Categoría" value={categoriaFiltro} onChange={(event) => { setCategoriaFiltro(event.target.value); setPage(0); }}>
            <MenuItem value="">Todas las categorías</MenuItem>
            {sistemas.map((item) => <MenuItem key={item.id} value={String(item.id)}>{item.nombre}</MenuItem>)}
          </TextField>
        </Stack>
        {seccionesFiltradas.length === 0 ? (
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
              No hay secciones para mostrar.
            </Typography>

            <Typography variant="body2" mt={0.5}>
              Crea una sección para comenzar.
            </Typography>
          </Box>
        ) : (
          <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Mostrando {seccionesFiltradas.length} resultado(s).</Typography>

            {/* Escritorio */}
            <Paper
              sx={{
                display: { xs: "none", md: "block" },
                border: "1px solid #e5e7eb",
                borderRadius: 2,
                overflow: "hidden",
                boxShadow: "none",
              }}
            >
              <TableContainer
                sx={{
                  maxHeight: 420,
                  overflowX: "hidden",
                  overflowY: "auto",
                }}
              >
                <Table
                  size="small"
                  stickyHeader
                  sx={{
                    tableLayout: "fixed",
                    width: "100%",
                  }}
                >
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ ...headCell, width: "28%" }}>
                        Categoría
                      </TableCell>

                      <TableCell sx={{ ...headCell, width: "30%" }}>
                        Sección
                      </TableCell>

                      <TableCell sx={{ ...headCell, width: "14%" }}>
                        Prefijo
                      </TableCell>

                      <TableCell sx={{ ...headCell, width: "13%" }}>
                        Estado
                      </TableCell>

                      <TableCell
                        sx={{ ...headCell, width: "14%" }}
                        align="center"
                      >
                        Acciones
                      </TableCell>
                    </TableRow>
                  </TableHead>

                  <TableBody>
                    {seccionesPaginadas.map((seccion) => (
                      <TableRow key={seccion.id} hover>
                        <TableCell sx={bodyCell}>
                          <Typography fontWeight={700}>
                            {obtenerNombreSistema(seccion.system_id)}
                          </Typography>
                        </TableCell>

                        <TableCell sx={bodyCell}>
                          <Typography fontWeight={800}>
                            {seccion.nombre}
                          </Typography>
                        </TableCell>

                        <TableCell sx={bodyCell}>
                          <PrefijoChip systemId={seccion.system_id} />
                        </TableCell>

                        <TableCell sx={bodyCell}>
                          <EstadoChip estado={seccion.estado} />
                        </TableCell>

                        <TableCell align="center" sx={bodyCell}>
                          <AccionesSeccion seccion={seccion} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <PaginacionSecciones />
            </Paper>

            {/* Móvil */}
            <Stack
              spacing={1.5}
              sx={{
                display: { xs: "flex", md: "none" },
              }}
            >
              {seccionesPaginadas.map((seccion) => (
                <Paper
                  key={seccion.id}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 3,
                    borderColor: "#e5e7eb",
                    bgcolor: "#ffffff",
                  }}
                >
                  <Stack spacing={1.4}>
                    <Stack
                      direction="row"
                      spacing={1}
                      justifyContent="space-between"
                      alignItems="flex-start"
                    >
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={800}
                          display="block"
                        >
                          Sección
                        </Typography>

                        <Typography
                          fontWeight={900}
                          sx={{
                            fontSize: 16,
                            lineHeight: 1.3,
                            wordBreak: "break-word",
                          }}
                        >
                          {seccion.nombre}
                        </Typography>
                      </Box>

                      <EstadoChip estado={seccion.estado} />
                    </Stack>

                    <Divider />

                    <Grid container spacing={1.2}>
                      <Grid size={{ xs: 12 }}>
                        <InfoItem
                          label="Categoría"
                          value={obtenerNombreSistema(seccion.system_id)}
                        />
                      </Grid>

                      <Grid size={{ xs: 12 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={800}
                          display="block"
                        >
                          Prefijo
                        </Typography>

                        <Box mt={0.5}>
                          <PrefijoChip systemId={seccion.system_id} />
                        </Box>
                      </Grid>
                    </Grid>

                    <AccionesSeccion seccion={seccion} mobile />
                  </Stack>
                </Paper>
              ))}

              <Paper
                sx={{
                  borderRadius: 2,
                  border: "1px solid #e5e7eb",
                  overflow: "hidden",
                }}
              >
                <PaginacionSecciones />
              </Paper>
            </Stack>
          </>
        )}
      </Paper>
    </Box>
  );
}

function InfoItem({ label, value }) {
  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        fontWeight={800}
        display="block"
      >
        {label}
      </Typography>

      <Typography
        variant="body2"
        fontWeight={800}
        sx={{
          wordBreak: "break-word",
          lineHeight: 1.35,
        }}
      >
        {value || "-"}
      </Typography>
    </Box>
  );
}

export default Secciones;
