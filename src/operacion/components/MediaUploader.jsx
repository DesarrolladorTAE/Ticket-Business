import { useEffect, useMemo, useState } from "react";
import { Box, IconButton, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import MovieRoundedIcon from "@mui/icons-material/MovieRounded";
import AudiotrackRoundedIcon from "@mui/icons-material/AudiotrackRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import { useDropzone } from "react-dropzone";

import { excedeLimite, formatoPeso, tipoDeMedia } from "../../modules/tickets/media";

/**
 * Carga de medios para tickets.
 *
 * Acepta cualquier formato: el backend sólo limita el tamaño y guarda todo en
 * Google Drive a través de MediaStorageService. La validación local replica ese
 * límite para no descubrir el rechazo después de enviar.
 */

function Miniatura({ archivo }) {
  const tipo = tipoDeMedia(archivo);

  const url = useMemo(
    () =>
      ["imagen", "video"].includes(tipo) && typeof URL !== "undefined"
        ? URL.createObjectURL(archivo)
        : null,
    [archivo, tipo],
  );

  useEffect(() => {
    if (!url) return undefined;

    return () => URL.revokeObjectURL(url);
  }, [url]);

  const estilo = {
    width: 34,
    height: 34,
    borderRadius: "6px",
    border: 1,
    borderColor: "divider",
    backgroundColor: "surface.subtle",
    display: "grid",
    placeItems: "center",
    overflow: "hidden",
    flexShrink: 0,
  };

  if (tipo === "imagen" && url) {
    return (
      <Box component="span" sx={estilo}>
        <Box
          component="img"
          src={url}
          alt={archivo.name}
          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </Box>
    );
  }

  if (tipo === "video" && url) {
    return (
      <Box component="span" sx={{ ...estilo, backgroundColor: "#000000" }}>
        <Box
          component="video"
          src={url}
          muted
          playsInline
          preload="metadata"
          sx={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </Box>
    );
  }

  const Icono =
    tipo === "video"
      ? MovieRoundedIcon
      : tipo === "audio"
        ? AudiotrackRoundedIcon
        : tipo === "pdf"
          ? PictureAsPdfRoundedIcon
          : InsertDriveFileRoundedIcon;

  return (
    <Box component="span" sx={estilo}>
      <Icono sx={{ fontSize: 18, color: "text.disabled" }} />
    </Box>
  );
}

function ArchivoFila({ archivo, onQuitar, disabled }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        border: 1,
        borderColor: "divider",
        borderRadius: "8px",
        px: 1,
        py: 0.75,
        backgroundColor: "background.paper",
      }}
    >
      <Miniatura archivo={archivo} />

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" noWrap title={archivo.name}>
          {archivo.name}
        </Typography>
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          {formatoPeso(archivo.size)}
        </Typography>
      </Box>

      <IconButton
        size="small"
        aria-label={`Quitar ${archivo.name}`}
        onClick={onQuitar}
        disabled={disabled}
      >
        <CloseRoundedIcon sx={{ fontSize: 16 }} />
      </IconButton>
    </Box>
  );
}

export default function MediaUploader({
  archivos = [],
  onChange,
  maxArchivos = 10,
  disabled = false,
}) {
  const [aviso, setAviso] = useState(null);

  const agregar = (recibidos) => {
    const siguientes = [...archivos];
    const rechazados = [];

    recibidos.forEach((archivo) => {
      if (excedeLimite(archivo)) {
        rechazados.push(`${archivo.name}: supera el límite`);
        return;
      }

      if (siguientes.length >= maxArchivos) {
        rechazados.push(`${archivo.name}: máximo ${maxArchivos} archivos`);
        return;
      }

      const duplicado = siguientes.some(
        (item) => item.name === archivo.name && item.size === archivo.size,
      );

      if (!duplicado) siguientes.push(archivo);
    });

    setAviso(rechazados.length > 0 ? rechazados.join(" · ") : null);
    onChange?.(siguientes);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: agregar,
    multiple: true,
    disabled,
  });

  const quitar = (indice) => {
    setAviso(null);
    onChange?.(archivos.filter((_, posicion) => posicion !== indice));
  };

  return (
    <Box>
      <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", mb: 0.75 }}>
        <Typography variant="overline" sx={{ color: "text.disabled" }}>
          Adjuntos
        </Typography>
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          {archivos.length}/{maxArchivos}
        </Typography>
      </Box>

      <Box
        {...getRootProps()}
        sx={(theme) => ({
          border: 1,
          borderStyle: "dashed",
          borderColor: isDragActive ? "primary.main" : "divider",
          borderRadius: "10px",
          px: 2,
          py: 1.75,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 0.5,
          textAlign: "center",
          cursor: disabled ? "default" : "pointer",
          backgroundColor: isDragActive ? theme.palette.action.selected : "transparent",
          transition: "border-color 120ms ease, background-color 120ms ease",
          "&:hover": disabled ? undefined : { borderColor: "text.disabled" },
        })}
      >
        <input {...getInputProps()} />
        <CloudUploadRoundedIcon sx={{ fontSize: 22, color: "text.disabled" }} />
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Arrastra archivos aquí o haz clic para elegirlos
        </Typography>
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          Cualquier formato y tamaño · se guardan en Drive
        </Typography>
      </Box>

      {archivos.length > 0 && (
        <Box sx={{ mt: 1, display: "flex", flexDirection: "column", gap: 0.75 }}>
          {archivos.map((archivo, indice) => (
            <ArchivoFila
              key={`${archivo.name}-${archivo.size}-${indice}`}
              archivo={archivo}
              onQuitar={() => quitar(indice)}
              disabled={disabled}
            />
          ))}
        </Box>
      )}

      {aviso && (
        <Typography variant="caption" sx={{ display: "block", mt: 0.75, color: "error.main" }}>
          {aviso}
        </Typography>
      )}
    </Box>
  );
}