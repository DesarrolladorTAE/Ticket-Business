import { useEffect, useMemo, useState } from "react";
import { Box, IconButton, Typography } from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import MovieRoundedIcon from "@mui/icons-material/MovieRounded";
import PictureAsPdfRoundedIcon from "@mui/icons-material/PictureAsPdfRounded";
import { useDropzone } from "react-dropzone";

/**
 * Carga de medios para tickets.
 *
 * Valida en el cliente exactamente los formatos y el tamaño que acepta
 * `TicketController@store` (20 MB, imágenes/PDF/Office/TXT/ZIP/video) para
 * evitar que el usuario descubra el rechazo después de enviar.
 */

const MEDIA_EXTENSIONES = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "jfif",
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "txt",
  "zip",
  "mp4",
  "mov",
  "avi",
  "webm",
];

const MEDIA_MAX_MB = 20;

const IMAGENES = ["jpg", "jpeg", "png", "webp", "jfif"];
const VIDEOS = ["mp4", "mov", "avi", "webm"];

const extensionDe = (nombre = "") => {
  const partes = nombre.split(".");

  return partes.length > 1 ? partes.pop().toLowerCase() : "";
};

const tipoDe = (archivo) => {
  const extension = extensionDe(archivo.name);

  if (IMAGENES.includes(extension)) return "imagen";
  if (VIDEOS.includes(extension)) return "video";
  if (extension === "pdf") return "pdf";

  return "archivo";
};

const formatearPeso = (bytes) => {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function Miniatura({ archivo, tipo }) {
  const url = useMemo(
    () => (tipo === "imagen" ? URL.createObjectURL(archivo) : null),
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

  const Icono =
    tipo === "video" ? MovieRoundedIcon : tipo === "pdf" ? PictureAsPdfRoundedIcon : InsertDriveFileRoundedIcon;

  return (
    <Box component="span" sx={estilo}>
      <Icono sx={{ fontSize: 18, color: "text.disabled" }} />
    </Box>
  );
}

function ArchivoFila({ archivo, onQuitar, disabled }) {
  const tipo = tipoDe(archivo);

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
      <Miniatura archivo={archivo} tipo={tipo} />

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="body2" noWrap title={archivo.name}>
          {archivo.name}
        </Typography>
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          {formatearPeso(archivo.size)}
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
  maxArchivos = 8,
  maxMb = MEDIA_MAX_MB,
  disabled = false,
}) {
  const [aviso, setAviso] = useState(null);

  const agregar = (recibidos) => {
    const siguientes = [...archivos];
    const rechazados = [];

    recibidos.forEach((archivo) => {
      const extension = extensionDe(archivo.name);

      if (!MEDIA_EXTENSIONES.includes(extension)) {
        rechazados.push(`${archivo.name}: formato no permitido`);
        return;
      }

      if (archivo.size > maxMb * 1024 * 1024) {
        rechazados.push(`${archivo.name}: supera ${maxMb} MB`);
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
          Imágenes, PDF, Word, Excel, TXT, ZIP o video · máximo {maxMb} MB por archivo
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
