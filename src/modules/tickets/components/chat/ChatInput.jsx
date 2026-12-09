import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import AttachFileIcon from "@mui/icons-material/AttachFile";
import ImageIcon from "@mui/icons-material/Image";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import MovieIcon from "@mui/icons-material/Movie";
import AudiotrackIcon from "@mui/icons-material/Audiotrack";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import SendIcon from "@mui/icons-material/Send";
import CloseIcon from "@mui/icons-material/Close";

import {
  excedeLimite,
  formatoPeso,
  MAX_ARCHIVOS_POR_MENSAJE,
  tipoDeMedia,
} from "../../media";

/*
 * Miniatura del archivo antes de enviarlo. Las imágenes y los videos se
 * muestran con su contenido; el resto conserva un icono según el tipo.
 */
function MiniaturaSeleccion({ archivo }) {
  const tipo = tipoDeMedia(archivo);

  const url = useMemo(() => {
    if (typeof URL === "undefined" || !URL.createObjectURL) return null;

    return ["imagen", "video"].includes(tipo)
      ? URL.createObjectURL(archivo)
      : null;
  }, [archivo, tipo]);

  useEffect(() => {
    if (!url) return undefined;

    return () => URL.revokeObjectURL(url);
  }, [url]);

  if (tipo === "imagen" && url) {
    return (
      <Box
        component="img"
        src={url}
        alt={archivo.name}
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          objectFit: "cover",
          flexShrink: 0,
          bgcolor: "#e5e7eb",
        }}
      />
    );
  }

  if (tipo === "video" && url) {
    return (
      <Box
        component="video"
        src={url}
        muted
        playsInline
        preload="metadata"
        sx={{
          width: 48,
          height: 48,
          borderRadius: 2,
          objectFit: "cover",
          flexShrink: 0,
          bgcolor: "#000000",
        }}
      />
    );
  }

  const Icono =
    tipo === "audio"
      ? AudiotrackIcon
      : tipo === "pdf"
        ? PictureAsPdfIcon
        : tipo === "imagen"
          ? ImageIcon
          : tipo === "video"
            ? MovieIcon
            : InsertDriveFileIcon;

  return (
    <Box
      sx={{
        width: 48,
        height: 48,
        borderRadius: 2,
        bgcolor: "#eff6ff",
        color: "#2563eb",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icono fontSize="small" />
    </Box>
  );
}

export default function ChatInput({
  text,
  setText,
  archivos,
  setArchivos,
  puedeGestionar,
  defaultTipoMensaje,
  enviando,
  enviarMensaje,
}) {
  const [tipoMensaje, setTipoMensaje] = useState(defaultTipoMensaje || "");
  const [aviso, setAviso] = useState("");

  const tipoMensajeValido =
    !puedeGestionar || ["private", "public"].includes(tipoMensaje);

  const puedeEnviar =
    !enviando && tipoMensajeValido && (text.trim() || archivos.length > 0);

  const enviar = () => {
    if (!puedeEnviar) return;

    enviarMensaje(puedeGestionar ? tipoMensaje : "public");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  };

  /*
   * Se acepta cualquier formato. El límite es de tamaño por archivo y de
   * cantidad por mensaje, igual que en la validación del backend.
   */
  const seleccionarArchivos = (e) => {
    const seleccionados = Array.from(e.target.files || []);

    if (seleccionados.length === 0) return;

    const rechazados = [];
    const validos = [];

    seleccionados.forEach((file) => {
      if (excedeLimite(file)) {
        rechazados.push(`${file.name} (supera el límite)`);
        return;
      }

      validos.push(file);
    });

    const siguientes = [...archivos];

    validos.forEach((file) => {
      const duplicado = siguientes.some(
        (item) => item.name === file.name && item.size === file.size,
      );

      if (duplicado) return;

      if (siguientes.length >= MAX_ARCHIVOS_POR_MENSAJE) {
        rechazados.push(`${file.name} (máximo ${MAX_ARCHIVOS_POR_MENSAJE})`);
        return;
      }

      siguientes.push(file);
    });

    setArchivos(siguientes);

    setAviso(rechazados.length ? `No se agregaron: ${rechazados.join(" · ")}` : "");

    e.target.value = "";
  };

  const quitarArchivo = (index) => {
    setAviso("");
    setArchivos((prev) =>
      prev.filter((_, archivoIndex) => archivoIndex !== index),
    );
  };

  return (
    <Paper
      sx={{
        p: { xs: 1, sm: 1.4 },
        borderRadius: { xs: 3, sm: 4 },
        border: "1px solid #e5e7eb",
        bgcolor: "#f8fafc",
        boxShadow: "0 -2px 8px rgba(15,23,42,0.05)",
      }}
    >
      <Stack spacing={1}>
        {archivos.length > 0 && (
          <Stack
            spacing={0.75}
            sx={{ maxHeight: { xs: 210, sm: 260 }, overflowY: "auto", pr: 0.5 }}
          >
            {archivos.map((archivo, index) => (
              <Box
                key={`${archivo.name}-${archivo.size}-${archivo.lastModified}-${index}`}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  p: 1,
                  bgcolor: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: 2.5,
                  minWidth: 0,
                }}
              >
                <MiniaturaSeleccion archivo={archivo} />

                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    sx={{
                      fontSize: { xs: 11.5, sm: 12 },
                      fontWeight: 900,
                      color: "#1f2937",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                      lineHeight: 1.25,
                    }}
                  >
                    {archivo.name}
                  </Typography>

                  <Typography
                    sx={{
                      fontSize: 10.5,
                      color: "#64748b",
                      mt: 0.2,
                    }}
                  >
                    Listo para enviar · {formatoPeso(archivo.size)}
                  </Typography>
                </Box>

                <IconButton
                  size="small"
                  color="error"
                  onClick={() => quitarArchivo(index)}
                  disabled={enviando}
                  sx={{
                    flexShrink: 0,
                    bgcolor: "#fff1f2",
                    width: 30,
                    height: 30,
                    "&:hover": {
                      bgcolor: "#ffe4e6",
                    },
                  }}
                >
                  <CloseIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </Stack>
        )}

        {aviso && (
          <Alert
            severity="warning"
            sx={{
              py: 0.25,
              "& .MuiAlert-message": { fontSize: 12 },
            }}
          >
            {aviso}
          </Alert>
        )}

        {puedeGestionar && (
          <TextField
            select
            size="small"
            label="Tipo de mensaje"
            value={tipoMensaje}
            onChange={(e) => setTipoMensaje(e.target.value)}
            disabled={enviando}
            sx={{
              width: { xs: "100%", sm: 270 },
              bgcolor: "#ffffff",
              borderRadius: 2,
              "& .MuiInputBase-root": {
                borderRadius: 2,
                fontWeight: 800,
                fontSize: 13,
              },
              "& .MuiInputLabel-root": {
                fontSize: 13,
              },
            }}
          >
            <MenuItem value="" disabled>
              Selecciona un tipo de mensaje
            </MenuItem>

            <MenuItem value="private">Nota interna</MenuItem>

            <MenuItem value="public">Responder al cliente</MenuItem>
          </TextField>
        )}

        {puedeGestionar && !tipoMensajeValido && (
          <Alert
            severity="warning"
            sx={{
              py: 0.25,
              "& .MuiAlert-message": {
                fontSize: 12,
              },
            }}
          >
            No tienes una preferencia de mensajes configurada. Selecciona Nota
            interna o Responder al cliente antes de enviar.
          </Alert>
        )}

        <Box
          sx={{
            display: "flex",
            alignItems: "flex-end",
            gap: { xs: 0.7, sm: 1 },
            p: { xs: 0.65, sm: 0.75 },
            borderRadius: 4,
            bgcolor: "#ffffff",
            border: "1px solid #e5e7eb",
            minWidth: 0,
          }}
        >
          <Tooltip title="Adjuntar archivos (cualquier formato)">
            <span>
              <IconButton
                component="label"
                disabled={enviando}
                sx={{
                  width: { xs: 38, sm: 40 },
                  height: { xs: 38, sm: 40 },
                  color: "#64748b",
                  flexShrink: 0,
                  bgcolor: "#f8fafc",
                  "&:hover": {
                    bgcolor: "#f1f5f9",
                  },
                }}
              >
                <AttachFileIcon fontSize="small" />

                <input hidden multiple type="file" onChange={seleccionarArchivos} />
              </IconButton>
            </span>
          </Tooltip>

          <TextField
            fullWidth
            multiline
            minRows={1}
            maxRows={4}
            placeholder="Escribe el mensaje..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={enviando}
            variant="standard"
            sx={{
              minWidth: 0,
              flex: 1,
            }}
            InputProps={{
              disableUnderline: true,
              sx: {
                fontSize: { xs: 13.5, sm: 14 },
                lineHeight: 1.45,
                py: 0.9,
                px: 0.3,
                maxHeight: 112,
                overflowY: "auto",
                color: "#111827",
                "& textarea": {
                  wordBreak: "break-word",
                  overflowWrap: "anywhere",
                },
              },
            }}
          />

          <Tooltip title="Enviar">
            <span>
              <IconButton
                disabled={!puedeEnviar}
                onClick={enviar}
                sx={{
                  width: { xs: 40, sm: 42 },
                  height: { xs: 40, sm: 42 },
                  bgcolor: puedeEnviar ? "#128c7e" : "#e5e7eb",
                  color: puedeEnviar ? "#ffffff" : "#94a3b8",
                  flexShrink: 0,
                  boxShadow: puedeEnviar
                    ? "0 2px 6px rgba(18,140,126,0.28)"
                    : "none",
                  "&:hover": {
                    bgcolor: puedeEnviar ? "#075e54" : "#e5e7eb",
                  },
                }}
              >
                {enviando ? (
                  <CircularProgress size={18} sx={{ color: "#ffffff" }} />
                ) : (
                  <SendIcon fontSize="small" />
                )}
              </IconButton>
            </span>
          </Tooltip>
        </Box>

        <Typography
          sx={{
            display: { xs: "none", sm: "block" },
            fontSize: 11,
            color: "#64748b",
            pl: 0.5,
          }}
        >
          Presiona Enter para enviar. Usa Shift + Enter para salto de línea.
          Hasta {MAX_ARCHIVOS_POR_MENSAJE} archivos, sin límite de tamaño.
        </Typography>
      </Stack>
    </Paper>
  );
}