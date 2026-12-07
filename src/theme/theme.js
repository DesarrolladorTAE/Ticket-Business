import { alpha, createTheme } from "@mui/material/styles";

/**
 * panel-ticket · Fase 1
 * ---------------------------------------------------------------------------
 * Sistema de diseño plano (bordes de 1px + tokens semánticos).
 *
 * Reglas del sistema:
 * 1. Cero elevaciones: `shadows` se anula por completo y los contenedores se
 *    delimitan con `theme.palette.divider`.
 * 2. Un único acento (índigo) reservado a CTAs, estados activos y foco.
 * 3. Todos los colores viven aquí; los componentes solo consumen tokens.
 *
 * El tema se instancia por modo (`light` / `dark`) para permitir el cambio
 * dinámico sin recargar la aplicación.
 */

export const SANS_FONT_STACK =
  '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const MONO_FONT_STACK =
  '"JetBrains Mono", "SFMono-Regular", ui-monospace, Menlo, Consolas, monospace';

/** Tokens base por modo. Fuente única de verdad para superficies y texto. */
export const surfaceTokens = {
  light: {
    background: "#F8FAFC",
    card: "#FFFFFF",
    column: "#F1F5F9",
    nav: "#FFFFFF",
    divider: "#E2E8F0",
    dividerStrong: "#CBD5E1",
    textPrimary: "#0F172A",
    textSecondary: "#64748B",
    textDisabled: "#94A3B8",
    accent: "#4F46E5",
    accentHover: "#4338CA",
    hoverWash: "rgba(15, 23, 42, 0.04)",
  },
  dark: {
    background: "#09090B",
    card: "#18181B",
    column: "#111114",
    nav: "#0C0C0F",
    divider: "#27272A",
    dividerStrong: "#3F3F46",
    textPrimary: "#FAFAFA",
    textSecondary: "#A1A1AA",
    textDisabled: "#71717A",
    accent: "#6366F1",
    accentHover: "#7C7CF5",
    hoverWash: "rgba(250, 250, 250, 0.06)",
  },
};

/** Hues pastel translúcidos para etiquetas y avatares (fondo + texto legible). */
const SOFT_HUES = {
  indigo: { light: "#4F46E5", dark: "#A5B4FC" },
  violet: { light: "#7C3AED", dark: "#C4B5FD" },
  sky: { light: "#0369A1", dark: "#7DD3FC" },
  teal: { light: "#0F766E", dark: "#5EEAD4" },
  amber: { light: "#B45309", dark: "#FCD34D" },
  rose: { light: "#BE123C", dark: "#FDA4AF" },
  lime: { light: "#4D7C0F", dark: "#BEF264" },
  slate: { light: "#475569", dark: "#CBD5E1" },
};

/** Prioridad: escala sobria (rojo/ámbar/gris) para no competir con el acento. */
const PRIORITY_HUES = {
  urgente: { light: "#DC2626", dark: "#F87171" },
  alta: { light: "#B45309", dark: "#FBBF24" },
  media: { light: "#64748B", dark: "#A1A1AA" },
  baja: { light: "#94A3B8", dark: "#71717A" },
};

const buildSoftPalette = (isDark) =>
  Object.fromEntries(
    Object.entries(SOFT_HUES).map(([key, hue]) => {
      const fg = isDark ? hue.dark : hue.light;

      return [key, { fg, bg: alpha(fg, isDark ? 0.14 : 0.09) }];
    }),
  );

const buildPriorityPalette = (isDark) =>
  Object.fromEntries(
    Object.entries(PRIORITY_HUES).map(([key, hue]) => {
      const main = isDark ? hue.dark : hue.light;

      return [key, { main, soft: alpha(main, isDark ? 0.16 : 0.1) }];
    }),
  );

/**
 * Crea el tema completo para un modo.
 * @param {"light"|"dark"} mode
 */
export function createAppTheme(mode = "light") {
  const isDark = mode === "dark";
  const tokens = surfaceTokens[isDark ? "dark" : "light"];
  const { accent, divider, background, card, column, nav } = tokens;

  const soft = buildSoftPalette(isDark);
  const priority = buildPriorityPalette(isDark);

  return createTheme({
    cssVariables: false,
    palette: {
      mode: isDark ? "dark" : "light",
      primary: {
        main: accent,
        dark: tokens.accentHover,
        light: alpha(accent, 0.72),
        contrastText: "#FFFFFF",
      },
      background: { default: background, paper: card },
      divider,
      text: {
        primary: tokens.textPrimary,
        secondary: tokens.textSecondary,
        disabled: tokens.textDisabled,
      },
      action: {
        active: tokens.textSecondary,
        hover: tokens.hoverWash,
        selected: alpha(accent, isDark ? 0.16 : 0.08),
      },
      // Extensiones semánticas propias del producto.
      surface: {
        card,
        column,
        nav,
        subtle: alpha(tokens.textPrimary, isDark ? 0.06 : 0.03),
        dividerStrong: tokens.dividerStrong,
      },
      soft,
      priority,
      status: {
        todo: isDark ? "#71717A" : "#94A3B8",
        in_progress: isDark ? "#818CF8" : accent,
        code_review: isDark ? "#2DD4BF" : "#0F766E",
        done: isDark ? "#4ADE80" : "#15803D",
      },
    },

    shape: { borderRadius: 8 },

    // Regla 1: ningún componente puede proyectar sombra.
    shadows: Array.from({ length: 25 }, () => "none"),

    typography: {
      fontFamily: SANS_FONT_STACK,
      fontWeightLight: 400,
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 600,
      h1: { fontSize: "1.5rem", fontWeight: 600, lineHeight: 1.3, letterSpacing: "-0.02em" },
      h2: { fontSize: "1.25rem", fontWeight: 600, lineHeight: 1.35, letterSpacing: "-0.015em" },
      h3: { fontSize: "1.0625rem", fontWeight: 600, lineHeight: 1.4, letterSpacing: "-0.01em" },
      h4: { fontSize: "0.9375rem", fontWeight: 600, lineHeight: 1.45, letterSpacing: "-0.01em" },
      h5: { fontSize: "0.875rem", fontWeight: 600, lineHeight: 1.45, letterSpacing: "-0.005em" },
      h6: { fontSize: "0.8125rem", fontWeight: 600, lineHeight: 1.5 },
      subtitle1: { fontSize: "0.875rem", fontWeight: 500, lineHeight: 1.5 },
      subtitle2: { fontSize: "0.8125rem", fontWeight: 500, lineHeight: 1.5 },
      body1: { fontSize: "0.875rem", fontWeight: 400, lineHeight: 1.55 },
      body2: { fontSize: "0.8125rem", fontWeight: 400, lineHeight: 1.55 },
      button: { fontSize: "0.8125rem", fontWeight: 600, lineHeight: 1.4, textTransform: "none" },
      caption: { fontSize: "0.75rem", fontWeight: 400, lineHeight: 1.4 },
      overline: {
        fontSize: "0.625rem",
        fontWeight: 600,
        lineHeight: 1.6,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
      },
      // Variante monoespaciada para IDs, folios y métricas.
      mono: {
        fontFamily: MONO_FONT_STACK,
        fontSize: "0.6875rem",
        fontWeight: 500,
        lineHeight: 1.5,
        letterSpacing: "0.02em",
      },
    },

    components: {
      MuiCssBaseline: {
        styleOverrides: {
          "html, body, #root": { height: "100%" },
          body: {
            backgroundColor: background,
            color: tokens.textPrimary,
            WebkitFontSmoothing: "antialiased",
            MozOsxFontSmoothing: "grayscale",
            fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"',
            textRendering: "optimizeLegibility",
          },
          "*": { boxSizing: "border-box" },
          "::selection": { backgroundColor: alpha(accent, 0.22) },
          "*:focus-visible": {
            outline: `2px solid ${alpha(accent, 0.6)}`,
            outlineOffset: 2,
          },
          // Los inputs de MUI ya dibujan su propio anillo: se evita el doble borde.
          "input:focus-visible, textarea:focus-visible, select:focus-visible": {
            outline: "none",
          },
          "*::-webkit-scrollbar": { width: 8, height: 8 },
          "*::-webkit-scrollbar-track": { backgroundColor: "transparent" },
          "*::-webkit-scrollbar-thumb": {
            backgroundColor: alpha(tokens.textSecondary, isDark ? 0.32 : 0.24),
            borderRadius: 8,
            border: "2px solid transparent",
            backgroundClip: "content-box",
          },
          "*::-webkit-scrollbar-thumb:hover": {
            backgroundColor: alpha(tokens.textSecondary, isDark ? 0.48 : 0.38),
          },
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": {
              animationDuration: "0.01ms !important",
              transitionDuration: "0.01ms !important",
            },
          },
        },
      },

      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: "none", boxShadow: "none" } },
      },

      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            border: `1px solid ${divider}`,
            borderRadius: 10,
            backgroundImage: "none",
            boxShadow: "none",
          },
        },
      },

      MuiButton: {
        defaultProps: { disableElevation: true, disableFocusRipple: true },
        styleOverrides: {
          root: {
            borderRadius: 8,
            minHeight: 34,
            paddingInline: 14,
            fontWeight: 600,
            fontSize: "0.8125rem",
            boxShadow: "none",
            "&:hover": { boxShadow: "none" },
          },
          sizeSmall: { minHeight: 30, paddingInline: 10, fontSize: "0.75rem" },
          containedPrimary: {
            backgroundColor: accent,
            "&:hover": { backgroundColor: tokens.accentHover },
            "&.Mui-disabled": { backgroundColor: alpha(accent, 0.32), color: "#FFFFFF" },
          },
          outlined: {
            borderColor: divider,
            color: tokens.textPrimary,
            "&:hover": { borderColor: tokens.dividerStrong, backgroundColor: tokens.hoverWash },
          },
          text: {
            color: tokens.textSecondary,
            "&:hover": { backgroundColor: tokens.hoverWash, color: tokens.textPrimary },
          },
        },
      },

      MuiIconButton: {
        defaultProps: { disableFocusRipple: true },
        styleOverrides: {
          root: {
            borderRadius: 8,
            color: tokens.textSecondary,
            "&:hover": { backgroundColor: tokens.hoverWash, color: tokens.textPrimary },
          },
          sizeSmall: { padding: 5 },
        },
      },

      MuiChip: {
        styleOverrides: {
          root: {
            height: 20,
            borderRadius: 6,
            fontSize: "0.6875rem",
            fontWeight: 500,
            letterSpacing: 0,
            backgroundColor: alpha(tokens.textPrimary, isDark ? 0.08 : 0.05),
            color: tokens.textSecondary,
          },
          label: { paddingInline: 8 },
          sizeSmall: { height: 20 },
          outlined: { borderColor: divider, backgroundColor: "transparent" },
        },
      },

      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontSize: "0.8125rem",
            backgroundColor: "transparent",
            transition: "box-shadow 120ms ease",
            "& .MuiOutlinedInput-notchedOutline": { borderColor: divider, borderWidth: 1 },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: tokens.dividerStrong,
            },
            "&.Mui-focused": { boxShadow: `0 0 0 3px ${alpha(accent, 0.14)}` },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: accent,
              borderWidth: 1,
            },
          },
          input: {
            paddingBlock: 8,
            paddingInline: 12,
            "&::placeholder": { color: tokens.textDisabled, opacity: 1 },
          },
          inputSizeSmall: { paddingBlock: 6, paddingInline: 10 },
        },
      },

      MuiMenu: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          paper: {
            marginTop: 6,
            minWidth: 200,
            border: `1px solid ${divider}`,
            borderRadius: 10,
            backgroundColor: card,
            boxShadow: "none",
            backgroundImage: "none",
          },
          list: { padding: 4 },
        },
      },

      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            minHeight: 32,
            fontSize: "0.8125rem",
            gap: 8,
            "&.Mui-selected": { backgroundColor: alpha(accent, isDark ? 0.18 : 0.1) },
            "&.Mui-selected:hover": { backgroundColor: alpha(accent, isDark ? 0.22 : 0.14) },
          },
        },
      },

      MuiDialog: {
        defaultProps: { slotProps: { paper: { elevation: 0 } } },
        styleOverrides: {
          paper: {
            border: `1px solid ${divider}`,
            borderRadius: 12,
            backgroundImage: "none",
            boxShadow: "none",
            backgroundColor: card,
          },
        },
      },

      MuiBackdrop: {
        styleOverrides: {
          root: {
            backgroundColor: alpha("#09090B", isDark ? 0.68 : 0.32),
            backdropFilter: "blur(3px)",
          },
        },
      },

      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 320 },
        styleOverrides: {
          tooltip: {
            backgroundColor: isDark ? "#27272A" : "#0F172A",
            color: "#FAFAFA",
            fontSize: "0.6875rem",
            fontWeight: 500,
            borderRadius: 6,
            padding: "4px 8px",
            boxShadow: "none",
          },
          arrow: { color: isDark ? "#27272A" : "#0F172A" },
        },
      },

      MuiAvatar: {
        styleOverrides: {
          root: { fontSize: "0.6875rem", fontWeight: 600, letterSpacing: 0 },
        },
      },

      MuiDivider: {
        styleOverrides: { root: { borderColor: divider } },
      },

      MuiLinearProgress: {
        styleOverrides: {
          root: { height: 4, borderRadius: 999, backgroundColor: alpha(accent, 0.14) },
          bar: { borderRadius: 999, backgroundColor: accent },
        },
      },

      MuiListItemButton: {
        styleOverrides: {
          root: { borderRadius: 8, minHeight: 34 },
        },
      },
    },
  });
}

/** Alias explícito para consumidores que esperan un factory. */
export const getTheme = createAppTheme;

export default createAppTheme;
