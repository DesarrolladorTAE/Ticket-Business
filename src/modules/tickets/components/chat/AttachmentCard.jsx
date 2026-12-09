import { Box, Typography } from "@mui/material";

import ImageIcon from "@mui/icons-material/Image";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

import ArticleIcon from "@mui/icons-material/Article";
import ArchiveIcon from "@mui/icons-material/Archive";
import MovieIcon from "@mui/icons-material/Movie";
import AudiotrackIcon from "@mui/icons-material/Audiotrack";
import SlideshowIcon from "@mui/icons-material/Slideshow";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";

import { tipoDeMedia } from "../../media";

const estiloTarjeta = (tipo) => ({
  color: tipo.color,
  bgcolor: tipo.bgcolor,
  border: `1px solid ${tipo.border}`,
  hover: tipo.hover,
});

function estiloPorTipo(tipo) {
  switch (tipo) {
    case "imagen":
      return estiloTarjeta({
        color: "#2563eb",
        bgcolor: "#eff6ff",
        border: "#bfdbfe",
        hover: "#dbeafe",
      });

    case "video":
      return estiloTarjeta({
        color: "#7c3aed",
        bgcolor: "#f5f3ff",
        border: "#ddd6fe",
        hover: "#ede9fe",
      });

    case "audio":
      return estiloTarjeta({
        color: "#0e7490",
        bgcolor: "#ecfeff",
        border: "#a5f3fc",
        hover: "#cffafe",
      });

    case "pdf":
      return estiloTarjeta({
        color: "#dc2626",
        bgcolor: "#fef2f2",
        border: "#fecaca",
        hover: "#fee2e2",
      });

    case "documento":
      return estiloTarjeta({
        color: "#1d4ed8",
        bgcolor: "#eff6ff",
        border: "#bfdbfe",
        hover: "#dbeafe",
      });

    case "comprimido":
      return estiloTarjeta({
        color: "#92400e",
        bgcolor: "#fffbeb",
        border: "#fde68a",
        hover: "#fef3c7",
      });

    default:
      return estiloTarjeta({
        color: "#475569",
        bgcolor: "#f8fafc",
        border: "#cbd5e1",
        hover: "#f1f5f9",
      });
  }
}

function iconoPorTipo(tipo) {
  switch (tipo) {
    case "imagen":
      return <ImageIcon fontSize="small" />;

    case "video":
      return <MovieIcon fontSize="small" />;

    case "audio":
      return <AudiotrackIcon fontSize="small" />;

    case "pdf":
      return <PictureAsPdfIcon fontSize="small" />;

    case "documento":
      return <ArticleIcon fontSize="small" />;

    case "comprimido":
      return <ArchiveIcon fontSize="small" />;

    default:
      return <InsertDriveFileIcon fontSize="small" />;
  }
}

function etiquetaPorTipo(tipo) {
  switch (tipo) {
    case "imagen":
      return "Imagen";

    case "video":
      return "Video";

    case "audio":
      return "Audio";

    case "pdf":
      return "PDF";

    case "documento":
      return "Documento";

    case "comprimido":
      return "Comprimido";

    default:
      return "Archivo";
  }
}

export default function AttachmentCard({ file, abrirArchivo, getArchivoUrl }) {
  const nombre =
    file?.nombre_archivo || file?.nombre || file?.file_name || "Archivo";
  const tipo = tipoDeMedia(file);
  const estilo = estiloPorTipo(tipo);
  const url = getArchivoUrl ? getArchivoUrl(file) : file?.url || "";
  const abrir = () => abrirArchivo?.(file);

  /*
   * Imagen: miniatura clicable.
   */
  if (tipo === "imagen") {
    return (
      <Box
        onClick={abrir}
        sx={{
          width: { xs: "100%", sm: 280 },
          maxWidth: "100%",
          borderRadius: 2.5,
          overflow: "hidden",
          cursor: "pointer",
          bgcolor: "#ffffff",
          border: "1px solid rgba(15,23,42,0.08)",
          boxShadow: "0 1px 2px rgba(15,23,42,0.12)",
          transition: "0.15s ease",
          "&:hover": {
            boxShadow: "0 3px 8px rgba(15,23,42,0.16)",
          },
        }}
      >
        <Box
          component="img"
          src={url}
          alt={nombre}
          loading="lazy"
          sx={{
            width: "100%",
            height: { xs: 150, sm: 210 },
            display: "block",
            objectFit: "cover",
            bgcolor: "#e5e7eb",
          }}
        />

        <Box sx={{ px: 1, py: 0.8 }}>
          <Typography
            sx={{
              fontSize: { xs: 11, sm: 11.5 },
              fontWeight: 900,
              color: "#1f2937",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              lineHeight: 1.25,
            }}
          >
            {nombre}
          </Typography>

          <Typography
            sx={{
              fontSize: 10,
              color: "#667781",
              mt: 0.2,
            }}
          >
            Tocar para ampliar
          </Typography>
        </Box>
      </Box>
    );
  }

  /*
   * Video: se reproduce dentro del chat.
   */
  if (tipo === "video") {
    return (
      <Box
        sx={{
          width: { xs: "100%", sm: 300 },
          maxWidth: "100%",
          borderRadius: 2.5,
          overflow: "hidden",
          bgcolor: "#000000",
          border: "1px solid rgba(15,23,42,0.12)",
        }}
      >
        <Box
          component="video"
          src={url}
          controls
          playsInline
          preload="metadata"
          sx={{
            display: "block",
            width: "100%",
            maxHeight: { xs: 220, sm: 260 },
            objectFit: "contain",
            bgcolor: "#000000",
          }}
        />

        <Box
          sx={{
            px: 1,
            py: 0.75,
            bgcolor: "#ffffff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Typography
            onClick={abrir}
            sx={{
              fontSize: { xs: 11, sm: 11.5 },
              fontWeight: 900,
              color: "#1f2937",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              cursor: "pointer",
              minWidth: 0,
            }}
          >
            {nombre}
          </Typography>

          <Typography
            onClick={abrir}
            sx={{
              fontSize: 10,
              fontWeight: 800,
              color: "#7c3aed",
              flexShrink: 0,
              cursor: "pointer",
            }}
          >
            Abrir
          </Typography>
        </Box>
      </Box>
    );
  }

  /*
   * Audio: reproductor compacto.
   */
  if (tipo === "audio") {
    return (
      <Box
        sx={{
          width: { xs: "100%", sm: 300 },
          maxWidth: "100%",
          borderRadius: 2.5,
          bgcolor: estilo.bgcolor,
          border: estilo.border,
          p: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}>
          <AudiotrackIcon sx={{ fontSize: 18, color: estilo.color, flexShrink: 0 }} />

          <Typography
            onClick={abrir}
            sx={{
              fontSize: { xs: 11, sm: 11.5 },
              fontWeight: 900,
              color: "#1f2937",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              cursor: "pointer",
              minWidth: 0,
            }}
          >
            {nombre}
          </Typography>
        </Box>

        <Box
          component="audio"
          src={url}
          controls
          preload="metadata"
          sx={{ display: "block", width: "100%", mt: 0.6, height: 32 }}
        />
      </Box>
    );
  }

  return (
    <Box
      onClick={abrir}
      sx={{
        width: { xs: "100%", sm: 280 },
        maxWidth: "100%",
        display: "flex",
        alignItems: "center",
        gap: 1,
        p: { xs: 0.85, sm: 0.95 },
        borderRadius: 2.5,
        bgcolor: estilo.bgcolor,
        border: estilo.border,
        cursor: "pointer",
        transition: "0.15s ease",
        overflow: "hidden",
        "&:hover": {
          bgcolor: estilo.hover,
          boxShadow: "0 2px 6px rgba(15,23,42,0.12)",
        },
      }}
    >
      <Box
        sx={{
          width: { xs: 34, sm: 38 },
          height: { xs: 34, sm: 38 },
          borderRadius: 2,
          bgcolor: "rgba(255,255,255,0.65)",
          color: estilo.color,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {tipo === "documento" && ["ppt", "pptx"].includes(
          String(nombre).split(".").pop()?.toLowerCase(),
        ) ? (
          <SlideshowIcon fontSize="small" />
        ) : (
          iconoPorTipo(tipo)
        )}
      </Box>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography
          sx={{
            fontSize: 10,
            fontWeight: 900,
            color: estilo.color,
            textTransform: "uppercase",
            letterSpacing: 0.35,
            lineHeight: 1.2,
          }}
        >
          {etiquetaPorTipo(tipo)}
        </Typography>

        <Typography
          sx={{
            fontSize: { xs: 11.5, sm: 12 },
            fontWeight: 900,
            color: "#1f2937",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            lineHeight: 1.25,
            mt: 0.2,
          }}
        >
          {nombre}
        </Typography>

        <Typography
          sx={{
            fontSize: 10,
            color: "#667781",
            mt: 0.2,
          }}
        >
          Abrir archivo
        </Typography>
      </Box>
    </Box>
  );
}