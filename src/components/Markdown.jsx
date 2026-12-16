import { Box, Divider, Link } from "@mui/material";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

/**
 * Render de Markdown para textos de ticket.
 *
 * Objetivo: que una descripción larga se pueda escanear de un vistazo
 * (títulos cortos, listas, negritas de etiqueta) en lugar de leerse como un
 * bloque de texto plano. Se usa en el borrador del asistente, en el detalle
 * del ticket y en las vistas de cliente.
 *
 * Decisiones:
 *  - `remark-breaks`: los saltos de línea simples se respetan como <br>. Así
 *    los tickets históricos (texto plano con "Listo cuando: …" en renglones
 *    separados) se siguen leyendo igual aunque no tengan Markdown.
 *  - Sin HTML crudo: react-markdown no interpreta HTML por defecto, y aquí no
 *    se habilita `rehype-raw`, así que un ticket no puede inyectar marcado.
 *  - Escala tipográfica contenida: estos textos viven dentro de tarjetas, no
 *    de una página; los encabezados no deben romper el ritmo del panel.
 */
const cuerpo = {
  fontSize: "0.875rem",
  lineHeight: 1.7,
  letterSpacing: "0.1px",
  wordBreak: "break-word",
};

const bloque = {
  mt: 0,
  mb: 1.25,
  "&:last-of-type": { mb: 0 },
};

/**
 * #6366F1 sobre el fondo oscuro queda en 3.9:1, insuficiente para texto de
 * 14 px. En oscuro se usa el índigo claro del tema (#A5B4FC), que pasa 8:1.
 */
const tintaEnlace = (theme) => (theme.palette.mode === "dark" ? "#A5B4FC" : theme.palette.primary.main);

const componentes = {
  h1: (props) => <Box component="h1" sx={{ ...cuerpo, ...bloque, fontSize: "1.0625rem", fontWeight: 700, lineHeight: 1.4, mt: 1.75, color: "text.primary" }} {...props} />,
  h2: (props) => <Box component="h2" sx={{ ...cuerpo, ...bloque, fontSize: "1rem", fontWeight: 700, lineHeight: 1.4, mt: 1.75, color: "text.primary" }} {...props} />,
  h3: (props) => <Box component="h3" sx={{ ...cuerpo, ...bloque, fontSize: "0.9375rem", fontWeight: 700, lineHeight: 1.45, mt: 1.5, color: "text.primary" }} {...props} />,
  h4: (props) => <Box component="h4" sx={{ ...cuerpo, ...bloque, fontSize: "0.8125rem", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", mt: 1.5, color: "text.secondary" }} {...props} />,
  h5: (props) => <Box component="h5" sx={{ ...cuerpo, ...bloque, fontSize: "0.8125rem", fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase", mt: 1.25, color: "text.secondary" }} {...props} />,
  h6: (props) => <Box component="h6" sx={{ ...cuerpo, ...bloque, fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", mt: 1.25, color: "text.disabled" }} {...props} />,

  p: (props) => <Box component="p" sx={{ ...cuerpo, ...bloque }} {...props} />,

  strong: (props) => <Box component="strong" sx={{ fontWeight: 700, color: "text.primary" }} {...props} />,
  em: (props) => <Box component="em" sx={{ fontStyle: "italic", color: "text.secondary" }} {...props} />,
  del: (props) => <Box component="del" sx={{ color: "text.disabled" }} {...props} />,

  ul: (props) => (
    <Box
      component="ul"
      sx={{ ...cuerpo, ...bloque, pl: 2.5, listStyleType: "disc", "& li::marker": { color: "text.secondary" } }}
      {...props}
    />
  ),
  ol: (props) => (
    <Box
      component="ol"
      sx={{ ...cuerpo, ...bloque, pl: 2.5, listStyleType: "decimal", "& li::marker": { color: "text.secondary", fontWeight: 600 } }}
      {...props}
    />
  ),
  li: (props) => (
    <Box
      component="li"
      sx={{ ...cuerpo, mb: 0.5, pl: 0.25, "& > p": { mb: 0.5 }, "& input[type='checkbox']": { mr: 0.75, mt: 0.4 } }}
      {...props}
    />
  ),

  a: ({ href, children, ...props }) => (
    <Link
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      underline="always"
      sx={(theme) => ({
        color: tintaEnlace(theme),
        fontWeight: 500,
        textUnderlineOffset: "2px",
        textDecorationColor: "currentColor",
      })}
      {...props}
    >
      {children}
    </Link>
  ),

  code: (props) => (
    <Box
      component="code"
      sx={{
        fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
        fontSize: "0.85em",
        px: 0.625,
        py: "1px",
        borderRadius: "4px",
        backgroundColor: "action.selected",
        border: 1,
        borderColor: "divider",
      }}
      {...props}
    />
  ),
  pre: (props) => (
    <Box
      component="pre"
      sx={{
        ...cuerpo,
        ...bloque,
        fontFamily: "'JetBrains Mono', 'SFMono-Regular', Consolas, monospace",
        fontSize: "0.8125rem",
        backgroundColor: "action.hover",
        border: 1,
        borderColor: "divider",
        borderRadius: "8px",
        p: 1.25,
        overflowX: "auto",
        "& code": { border: 0, p: 0, backgroundColor: "transparent", fontSize: "inherit" },
      }}
      {...props}
    />
  ),

  blockquote: (props) => (
    <Box
      component="blockquote"
      sx={{
        ...cuerpo,
        ...bloque,
        m: 0,
        mb: 1.25,
        pl: 1.5,
        borderLeft: 3,
        borderColor: "primary.main",
        color: "text.secondary",
        fontStyle: "italic",
      }}
      {...props}
    />
  ),

  hr: () => <Divider sx={{ my: 1.5 }} />,

  table: (props) => (
    <Box sx={{ ...bloque, overflowX: "auto" }}>
      <Box
        component="table"
        sx={{ ...cuerpo, borderCollapse: "collapse", width: "100%", "& th, & td": { border: 1, borderColor: "divider", px: 1, py: 0.5, textAlign: "left", verticalAlign: "top" } }}
        {...props}
      />
    </Box>
  ),
  th: (props) => <Box component="th" sx={{ fontWeight: 700, backgroundColor: "action.selected", color: "text.primary" }} {...props} />,

  img: ({ src, alt, ...props }) => (
    <Box
      component="img"
      src={src}
      alt={alt ?? ""}
      loading="lazy"
      sx={{ maxWidth: "100%", borderRadius: "8px", border: 1, borderColor: "divider", my: 1, display: "block" }}
      {...props}
    />
  ),
};

export default function Markdown({ children, sx = {} }) {
  const texto = typeof children === "string" ? children : String(children ?? "");

  if (texto.trim() === "") {
    return null;
  }

  return (
    <Box
      sx={{
        ...cuerpo,
        color: "text.primary",
        "& > :first-of-type": { mt: 0 },
        "& > :last-child": { mb: 0 },
        ...sx,
      }}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={componentes}>
        {texto}
      </ReactMarkdown>
    </Box>
  );
}
