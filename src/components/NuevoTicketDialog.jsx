import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  Divider,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";

import { COLUMNAS, EQUIPO, PRIORIDADES } from "../services/scrumService";

const PUNTOS = [1, 2, 3, 5, 8, 13];

const ESTADO_INICIAL = {
  titulo: "",
  descripcion: "",
  responsable_id: EQUIPO[0].id,
  prioridad: "media",
  story_points: 3,
  estado: "todo",
  etiqueta: "",
};

/** Alta rápida de ticket. Escribe a través del store, nunca del componente. */
export default function NuevoTicketDialog({ abierto, onCerrar, onCrear }) {
  const [formulario, setFormulario] = useState(ESTADO_INICIAL);
  const [error, setError] = useState(null);

  const actualizar = (campo) => (evento) =>
    setFormulario((previo) => ({ ...previo, [campo]: evento.target.value }));

  const guardar = () => {
    if (formulario.titulo.trim().length < 4) {
      setError("El título necesita al menos 4 caracteres.");
      return;
    }

    onCrear({
      ...formulario,
      titulo: formulario.titulo.trim(),
      etiqueta: formulario.etiqueta.trim() || "General",
    });
  };

  return (
    <Dialog
      open={abierto}
      onClose={onCerrar}
      aria-labelledby="nuevo-ticket-titulo"
      slotProps={{ paper: { sx: { width: 460, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ p: 2.5, pb: 1.5 }}>
        <Typography id="nuevo-ticket-titulo" variant="h3">
          Nuevo ticket
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
          Se agrega al Sprint activo y hereda el contrato de datos del tablero.
        </Typography>
      </Box>

      <Divider />

      <Box sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.75 }}>
        <TextField
          label="Título"
          size="small"
          autoFocus
          value={formulario.titulo}
          onChange={actualizar("titulo")}
          placeholder="Qué debe resolverse"
          error={Boolean(error)}
        />

        <TextField
          label="Descripción"
          size="small"
          multiline
          minRows={2}
          value={formulario.descripcion}
          onChange={actualizar("descripcion")}
          placeholder="Contexto y criterio de aceptación"
        />

        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.75 }}>
          <TextField select label="Responsable" size="small" value={formulario.responsable_id} onChange={actualizar("responsable_id")}>
            {EQUIPO.map((persona) => (
              <MenuItem key={persona.id} value={persona.id}>
                {persona.nombre} {persona.apellido}
              </MenuItem>
            ))}
          </TextField>

          <TextField select label="Prioridad" size="small" value={formulario.prioridad} onChange={actualizar("prioridad")}>
            {Object.entries(PRIORIDADES).map(([clave, prioridad]) => (
              <MenuItem key={clave} value={clave}>
                {prioridad.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField select label="Story points" size="small" value={formulario.story_points} onChange={actualizar("story_points")}>
            {PUNTOS.map((punto) => (
              <MenuItem key={punto} value={punto}>
                {punto} pts
              </MenuItem>
            ))}
          </TextField>

          <TextField select label="Columna" size="small" value={formulario.estado} onChange={actualizar("estado")}>
            {COLUMNAS.map((columna) => (
              <MenuItem key={columna.id} value={columna.id}>
                {columna.nombre}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <TextField
          label="Etiqueta"
          size="small"
          value={formulario.etiqueta}
          onChange={actualizar("etiqueta")}
          placeholder="Épica o categoría (una sola)"
        />

        {error && (
          <Typography variant="caption" sx={{ color: "priority.urgente.main" }}>
            {error}
          </Typography>
        )}
      </Box>

      <Divider />

      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={guardar}>
          Crear ticket
        </Button>
      </DialogActions>
    </Dialog>
  );
}
