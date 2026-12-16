import { useEffect, useRef, useState } from "react";
import { Button, Tooltip } from "@mui/material";
import ContentCopyRoundedIcon from "@mui/icons-material/ContentCopyRounded";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";

/**
 * Copia el Markdown de un ticket al portapapeles.
 *
 * Se usa para pegarlo en un agente de IA. `navigator.clipboard` exige contexto
 * seguro, así que queda el respaldo con `execCommand` para cuando el panel se
 * abre por HTTP o dentro de un iframe restringido.
 */
const copiarAlPortapapeles = async (contenido) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(contenido);
    return;
  }

  const area = document.createElement("textarea");

  area.value = contenido;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";

  document.body.appendChild(area);
  area.select();

  const listo = document.execCommand("copy");

  area.remove();

  if (!listo) {
    throw new Error("El navegador no permitió copiar.");
  }
};

export default function BotonCopiarMarkdown({ contenido, resolverContenido, etiqueta = "Copiar MD", disabled = false, sx = {} }) {
  const [estado, setEstado] = useState("listo");
  const temporizador = useRef(null);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  const manejarClic = async () => {
    clearTimeout(temporizador.current);
    setEstado("preparando");

    let texto = String(contenido ?? "");

    /*
     * `resolverContenido` pide enlaces frescos (los del panel vencen en 30
     * minutos). Si esa llamada falla, se copia igual lo que ya está en
     * pantalla: es mejor un enlace corto que ningún Markdown.
     */
    if (typeof resolverContenido === "function") {
      try {
        texto = String((await resolverContenido()) ?? texto);
      } catch {
        texto = String(contenido ?? "");
      }
    }

    try {
      await copiarAlPortapapeles(texto);
      setEstado("copiado");
    } catch {
      setEstado("error");
    }

    temporizador.current = setTimeout(() => setEstado("listo"), 2200);
  };

  const apariencia = {
    listo: { texto: etiqueta, Icono: ContentCopyRoundedIcon, color: "text.secondary" },
    preparando: { texto: "Preparando…", Icono: ContentCopyRoundedIcon, color: "text.disabled" },
    copiado: { texto: "Copiado", Icono: CheckRoundedIcon, color: "success.main" },
    error: { texto: "No se pudo copiar", Icono: ErrorOutlineRoundedIcon, color: "error.main" },
  }[estado];

  const { Icono } = apariencia;

  return (
    <Tooltip title={estado === "error" ? "Revisa los permisos del portapapeles" : "Copia el Markdown para pegarlo en un agente de IA"}>
      <span>
        <Button
          size="small"
          disableRipple
          disabled={disabled}
          onClick={manejarClic}
          startIcon={<Icono fontSize="inherit" />}
          sx={{ textTransform: "none", fontSize: "0.75rem", minWidth: 0, color: apariencia.color, ...sx }}
        >
          {apariencia.texto}
        </Button>
      </span>
    </Tooltip>
  );
}
