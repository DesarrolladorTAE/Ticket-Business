import { useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import Markdown from "../../components/Markdown";

/**
 * Campo de descripción con vista previa.
 *
 * La descripción de un ticket se lee mucho más rápido con Markdown
 * renderizado (listas, negritas de etiqueta, enlaces) que con texto plano.
 * Aquí se alterna entre editar el Markdown crudo y verlo como lo verá quien
 * lo consulte después, sin salir del formulario.
 */
export default function DescripcionConVista({
  valor = "",
  onChange,
  etiqueta = "Descripción",
  minRows = 6,
  limite,
  ayuda,
  placeholder,
  disabled = false,
}) {
  const [verVista, setVerVista] = useState(false);

  const texto = String(valor ?? "");
  const vacio = texto.trim() === "";

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 0.75 }}>
        <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
          {etiqueta}
        </Typography>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {limite ? (
            <Typography variant="caption" sx={{ color: texto.length > limite ? "error.main" : "text.disabled" }}>
              {texto.length}/{limite}
            </Typography>
          ) : null}

          <Button
            size="small"
            disableRipple
            startIcon={verVista ? <EditRoundedIcon fontSize="inherit" /> : <VisibilityRoundedIcon fontSize="inherit" />}
            onClick={() => setVerVista((previo) => !previo)}
            sx={{ textTransform: "none", fontSize: "0.75rem", minWidth: 0, color: "primary.main" }}
          >
            {verVista ? "Editar" : "Vista previa"}
          </Button>
        </Box>
      </Box>

      {verVista ? (
        <Box
          sx={(theme) => ({
            border: 1,
            borderColor: "divider",
            borderRadius: "10px",
            px: 1.75,
            py: 1.5,
            // Fondo hundido (más oscuro que la tarjeta) para que la vista
            // previa no se confunda con el campo editable de arriba.
            backgroundColor: "background.default",
            boxShadow: theme.palette.mode === "dark" ? "inset 0 0 0 1px rgba(250, 250, 250, 0.06)" : "inset 0 0 0 1px rgba(15, 23, 42, 0.04)",
            minHeight: 24 * minRows - 24,
          })}
        >
          {vacio ? (
            <Typography variant="body2" sx={{ color: "text.disabled" }}>
              Todavía no hay texto que previsualizar.
            </Typography>
          ) : (
            <Markdown>{texto}</Markdown>
          )}
        </Box>
      ) : (
        <TextField
          fullWidth
          multiline
          minRows={minRows}
          value={texto}
          onChange={onChange}
          disabled={disabled}
          placeholder={placeholder}
          size="small"
          helperText={ayuda}
          slotProps={{ formHelperText: { sx: { mx: 0 } } }}
        />
      )}

      {verVista && ayuda ? (
        <Typography variant="caption" sx={{ display: "block", mt: 0.5, color: "text.disabled" }}>
          {ayuda}
        </Typography>
      ) : null}
    </Box>
  );
}
