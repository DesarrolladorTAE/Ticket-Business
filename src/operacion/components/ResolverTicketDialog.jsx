import { useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  TextField,
  Typography,
} from "@mui/material";

/**
 * Cierre por parte del agente: exige la retroalimentación que revisará
 * administración antes de cerrar el ticket.
 */
export default function ResolverTicketDialog({
  abierto,
  ticket,
  guardando = false,
  error = null,
  onCerrar,
  onConfirmar,
}) {
  const [feedback, setFeedback] = useState("");
  const [errorLocal, setErrorLocal] = useState(null);

  const enviar = () => {
    const texto = feedback.trim();

    if (texto.length < 10) {
      setErrorLocal("Describe la solución con al menos 10 caracteres.");

      return;
    }

    setErrorLocal(null);
    onConfirmar?.(texto);
  };

  return (
    <Dialog
      open={abierto}
      onClose={guardando ? undefined : onCerrar}
      maxWidth="xs"
      fullWidth
      slotProps={{ paper: { sx: { width: 460, maxWidth: "100%" } } }}
    >
      <DialogContent sx={{ p: 3, pb: 1.5 }}>
        <Typography variant="h3" sx={{ fontSize: "1rem", mb: 0.5 }}>
          Marcar como resuelto
        </Typography>

        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {ticket?.folio} · {ticket?.titulo}
        </Typography>

        <TextField
          autoFocus
          fullWidth
          multiline
          minRows={4}
          label="Retroalimentación"
          placeholder="Qué se corrigió, cómo se validó y cualquier dato que administración necesite para revisar."
          value={feedback}
          onChange={(evento) => {
            setFeedback(evento.target.value);
            if (errorLocal) setErrorLocal(null);
          }}
          error={Boolean(errorLocal)}
          helperText={
            errorLocal ??
            "Se enviará por correo a administración y quedará visible en el ticket."
          }
          slotProps={{ htmlInput: { maxLength: 2000 } }}
        />

        {error && (
          <Typography variant="caption" sx={{ color: "error.main", display: "block", mt: 1 }}>
            {error}
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, pt: 1 }}>
        <Button onClick={onCerrar} disabled={guardando} variant="text">
          Cancelar
        </Button>
        <Button onClick={enviar} variant="contained" disabled={guardando}>
          {guardando ? "Enviando…" : "Resolver y avisar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
