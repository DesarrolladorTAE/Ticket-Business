import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";

import {
  crearTicket,
  listarClientes,
  listarEtiquetas,
  listarOpcionesSistemas,
  listarPrioridades,
  listarSecciones,
} from "../services/api";
import { mensajeError } from "../hooks/useAsyncData";
import { Aviso } from "../ui/kit";

const enDosSemanas = () => {
  const fecha = new Date();

  fecha.setDate(fecha.getDate() + 14);

  return fecha.toISOString().slice(0, 10);
};

const FORMULARIO_VACIO = {
  titulo: "",
  descripcion: "",
  system_id: "",
  category_id: "",
  priority_id: "",
  client_id: "",
  due_date: enDosSemanas(),
  tag_ids: [],
};

/**
 * Alta de ticket contra `POST /tickets` (multipart, tal como espera Laravel).
 * Los catálogos se cargan de la API; no hay listas fijas en el cliente.
 */
export default function TicketFormDialog({ abierto, onCerrar, onCreado }) {
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [catalogos, setCatalogos] = useState({ sistemas: [], secciones: [], prioridades: [], etiquetas: [], clientes: [] });
  const [archivos, setArchivos] = useState([]);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const archivoRef = useRef(null);

  useEffect(() => {
    if (!abierto) return;

    let vigente = true;

    const cargar = async () => {
      const [sistemas, secciones, prioridades, etiquetas, clientes] = await Promise.allSettled([
        listarOpcionesSistemas(),
        listarSecciones(),
        listarPrioridades(),
        listarEtiquetas(),
        listarClientes(),
      ]);

      if (!vigente) return;

      const valor = (resultado) => (resultado.status === "fulfilled" ? resultado.value : []);

      setCatalogos({
        sistemas: valor(sistemas),
        secciones: valor(secciones).filter((seccion) => Number(seccion.estado ?? 1) === 1),
        prioridades: valor(prioridades),
        etiquetas: valor(etiquetas).filter((etiqueta) => etiqueta.estado !== false),
        clientes: valor(clientes).filas ?? [],
      });

      setFormulario((previo) => ({
        ...previo,
        system_id: previo.system_id || valor(sistemas)[0]?.id || "",
        priority_id:
          previo.priority_id ||
          valor(prioridades).find((prioridad) => /media|normal/i.test(prioridad.nombre))?.id ||
          valor(prioridades)[0]?.id ||
          "",
      }));
    };

    cargar();

    return () => {
      vigente = false;
    };
  }, [abierto]);

  const seccionesDisponibles = useMemo(
    () =>
      catalogos.secciones.filter(
        (seccion) => String(seccion.system_id) === String(formulario.system_id),
      ),
    [catalogos.secciones, formulario.system_id],
  );

  const actualizar = (campo) => (evento) => {
    const valor = evento.target.value;

    setFormulario((previo) => {
      if (campo === "system_id") {
        return { ...previo, system_id: valor, category_id: "" };
      }

      return { ...previo, [campo]: valor };
    });
  };

  const alternarEtiqueta = (id) =>
    setFormulario((previo) => ({
      ...previo,
      tag_ids: previo.tag_ids.includes(id)
        ? previo.tag_ids.filter((valor) => valor !== id)
        : [...previo.tag_ids, id],
    }));

  const cerrar = () => {
    if (guardando) return;

    setFormulario(FORMULARIO_VACIO);
    setArchivos([]);
    setError(null);
    onCerrar();
  };

  const guardar = async () => {
    if (formulario.titulo.trim().length < 4) {
      setError("El título necesita al menos 4 caracteres.");
      return;
    }
    if (formulario.descripcion.trim().length < 4) {
      setError("Describe el problema para que el equipo pueda atenderlo.");
      return;
    }
    if (!formulario.system_id || !formulario.category_id || !formulario.priority_id) {
      setError("Selecciona categoría, sección y prioridad.");
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const datos = new FormData();

      datos.append("titulo", formulario.titulo.trim());
      datos.append("descripcion", formulario.descripcion.trim());
      datos.append("system_id", formulario.system_id);
      datos.append("category_id", formulario.category_id);
      datos.append("priority_id", formulario.priority_id);
      datos.append("due_date", formulario.due_date);

      if (formulario.client_id) datos.append("client_id", formulario.client_id);
      formulario.tag_ids.forEach((id) => datos.append("tag_ids[]", id));
      archivos.forEach((archivo) => datos.append("archivos[]", archivo));

      const ticket = await crearTicket(datos);

      setFormulario(FORMULARIO_VACIO);
      setArchivos([]);
      onCreado?.(ticket);
    } catch (fallo) {
      setError(mensajeError(fallo, "No fue posible crear el ticket."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog
      open={abierto}
      onClose={cerrar}
      aria-labelledby="nuevo-ticket-titulo"
      slotProps={{ paper: { sx: { width: 560, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Typography id="nuevo-ticket-titulo" variant="h3">
          Nuevo ticket
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
          Se registra con el flujo actual: sistema, sección, prioridad y vencimiento.
        </Typography>
      </Box>

      <Divider />

      <DialogContent sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.75 }}>
        <TextField
          label="Título"
          size="small"
          autoFocus
          value={formulario.titulo}
          onChange={actualizar("titulo")}
          inputProps={{ maxLength: 200 }}
        />

        <TextField
          label="Descripción"
          size="small"
          multiline
          minRows={3}
          value={formulario.descripcion}
          onChange={actualizar("descripcion")}
        />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.75 }}>
          <TextField select label="Categoría" size="small" value={formulario.system_id} onChange={actualizar("system_id")}>
            {catalogos.sistemas.map((sistema) => (
              <MenuItem key={sistema.id} value={sistema.id}>
                {sistema.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Sección"
            size="small"
            value={formulario.category_id}
            onChange={actualizar("category_id")}
            disabled={seccionesDisponibles.length === 0}
            helperText={seccionesDisponibles.length === 0 ? "Esta categoría no tiene secciones" : undefined}
          >
            {seccionesDisponibles.map((seccion) => (
              <MenuItem key={seccion.id} value={seccion.id}>
                {seccion.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            select
            label="Prioridad"
            size="small"
            value={formulario.priority_id}
            onChange={actualizar("priority_id")}
          >
            {catalogos.prioridades.map((prioridad) => (
              <MenuItem key={prioridad.id} value={prioridad.id}>
                {prioridad.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="Vencimiento"
            type="date"
            size="small"
            value={formulario.due_date}
            onChange={actualizar("due_date")}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          {catalogos.clientes.length > 0 && (
            <TextField
              select
              label="Cliente"
              size="small"
              value={formulario.client_id}
              onChange={actualizar("client_id")}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            >
              <MenuItem value="">Sin cliente asociado</MenuItem>
              {catalogos.clientes.map((cliente) => (
                <MenuItem key={cliente.id} value={cliente.id}>
                  {cliente.nombre}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>

        {catalogos.etiquetas.length > 0 && (
          <Box>
            <Typography variant="overline" sx={{ color: "text.disabled" }}>
              Etiquetas
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
              {catalogos.etiquetas.map((etiqueta) => {
                const activa = formulario.tag_ids.includes(etiqueta.id);

                return (
                  <Chip
                    key={etiqueta.id}
                    label={etiqueta.nombre}
                    size="small"
                    onClick={() => alternarEtiqueta(etiqueta.id)}
                    variant={activa ? "filled" : "outlined"}
                    sx={
                      activa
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
          </Box>
        )}

        <Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<AttachFileRoundedIcon sx={{ fontSize: 16 }} />}
            onClick={() => archivoRef.current?.click()}
          >
            Adjuntar archivos
          </Button>
          <Box
            component="input"
            ref={archivoRef}
            type="file"
            multiple
            hidden
            onChange={(evento) => setArchivos(Array.from(evento.target.files ?? []))}
          />
          {archivos.length > 0 && (
            <Typography variant="caption" sx={{ display: "block", mt: 0.75, color: "text.secondary" }}>
              {archivos.length} archivo(s): {archivos.map((archivo) => archivo.name).join(", ")}
            </Typography>
          )}
        </Box>

        {error && <Aviso>{error}</Aviso>}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={cerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={guardar} disabled={guardando}>
          {guardando ? "Creando…" : "Crear ticket"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
