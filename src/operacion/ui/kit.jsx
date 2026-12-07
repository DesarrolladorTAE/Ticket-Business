/* eslint-disable react-refresh/only-export-components */
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  IconButton,
  InputAdornment,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import InboxRoundedIcon from "@mui/icons-material/InboxRounded";

const TONOS_AVATAR = ["indigo", "teal", "amber", "rose", "violet", "sky", "lime"];

export const tonoAvatar = (id = 0) => TONOS_AVATAR[Math.abs(Number(id) || 0) % TONOS_AVATAR.length];

export const PRIORIDAD_TOKEN = (nombre) => {
  const valor = String(nombre ?? "").toLowerCase();

  if (valor.includes("urg")) return "urgente";
  if (valor.includes("alt") || valor.includes("crit")) return "alta";
  if (valor.includes("baj")) return "baja";

  return "media";
};

const aFecha = (valor) => {
  // `date` puro de MySQL/Laravel se interpreta como UTC; aquí se conserva el día local.
  if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [anio, mes, dia] = valor.split("-").map(Number);

    return new Date(anio, mes - 1, dia);
  }

  return new Date(valor);
};

export const fechaCorta = (valor) => {
  if (!valor) return "—";

  const fecha = aFecha(valor);

  if (Number.isNaN(fecha.getTime())) return "—";

  return new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short" }).format(fecha);
};

export const fechaHora = (valor) => {
  if (!valor) return "—";

  const fecha = aFecha(valor);

  if (Number.isNaN(fecha.getTime())) return "—";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
};

/* --------------------------------- Cabecera -------------------------------- */

export function PageHeader({ titulo, descripcion, children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "space-between",
        gap: 2,
        flexWrap: "wrap",
        mb: 2.5,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="h2" component="h1">
          {titulo}
        </Typography>
        {descripcion && (
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
            {descripcion}
          </Typography>
        )}
      </Box>
      {children && <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>{children}</Box>}
    </Box>
  );
}

/* ---------------------------------- Panel ---------------------------------- */

export function Panel({ children, sx = {}, sinPadding = false }) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: "10px",
        backgroundColor: "background.paper",
        overflow: "hidden",
        ...(sinPadding ? {} : { p: 2 }),
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}

/* --------------------------------- Estados --------------------------------- */

export function EmptyState({ titulo = "Sin resultados", descripcion, Icono = InboxRoundedIcon, accion }) {
  return (
    <Box sx={{ py: 6, px: 2, textAlign: "center" }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          mx: "auto",
          borderRadius: "9px",
          border: 1,
          borderColor: "divider",
          display: "grid",
          placeItems: "center",
          color: "text.disabled",
          mb: 1.5,
        }}
      >
        <Icono sx={{ fontSize: 18 }} />
      </Box>
      <Typography variant="h5" sx={{ color: "text.primary" }}>
        {titulo}
      </Typography>
      {descripcion && (
        <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mt: 0.5 }}>
          {descripcion}
        </Typography>
      )}
      {accion && <Box sx={{ mt: 2 }}>{accion}</Box>}
    </Box>
  );
}

export function LoadingBlock({ filas = 6 }) {
  return (
    <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1 }}>
      {Array.from({ length: filas }).map((_, indice) => (
        <Skeleton key={indice} variant="rounded" height={30} sx={{ borderRadius: "6px" }} />
      ))}
    </Box>
  );
}

export function Aviso({ children, tono = "urgente" }) {
  if (!children) return null;

  return (
    <Typography
      variant="caption"
      sx={(theme) => ({ display: "block", color: theme.palette.priority[tono]?.main ?? "text.secondary" })}
    >
      {children}
    </Typography>
  );
}

/* --------------------------------- Métricas -------------------------------- */

export function StatCard({ etiqueta, valor, detalle, tono }) {
  return (
    <Box
      sx={{
        border: 1,
        borderColor: "divider",
        borderRadius: "10px",
        backgroundColor: "background.paper",
        px: 1.75,
        py: 1.5,
        minWidth: 0,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
        <Typography variant="overline" sx={{ color: "text.disabled" }}>
          {etiqueta}
        </Typography>
        {tono && (
          <Box
            component="span"
            sx={(theme) => ({
              width: 6,
              height: 6,
              borderRadius: "50%",
              backgroundColor: theme.palette.priority[tono]?.main ?? theme.palette.primary.main,
            })}
          />
        )}
      </Box>
      <Typography
        sx={(theme) => ({
          fontFamily: theme.typography.mono.fontFamily,
          fontSize: "1.25rem",
          fontWeight: 600,
          letterSpacing: "-0.02em",
          lineHeight: 1.4,
          color: "text.primary",
        })}
      >
        {valor}
      </Typography>
      {detalle && (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {detalle}
        </Typography>
      )}
    </Box>
  );
}

/* ------------------------------ Pills y chips ------------------------------ */

export function StatusPill({ nombre, color, compacto = false }) {
  return (
    <Box
      component="span"
      sx={(theme) => {
        const base = color || theme.palette.text.secondary;

        return {
          display: "inline-flex",
          alignItems: "center",
          gap: 0.625,
          height: compacto ? 20 : 22,
          px: compacto ? 0.75 : 1,
          borderRadius: "5px",
          backgroundColor: alpha(base, theme.palette.mode === "dark" ? 0.2 : 0.1),
          color: theme.palette.mode === "dark" ? alpha(base, 0.95) : base,
          fontSize: "0.6875rem",
          fontWeight: 500,
          whiteSpace: "nowrap",
          maxWidth: "100%",
        };
      }}
    >
      <Box
        component="span"
        sx={{ width: 5, height: 5, borderRadius: "50%", backgroundColor: color || "text.secondary", flexShrink: 0 }}
      />
      {nombre}
    </Box>
  );
}

export function PriorityBars({ nombre, mostrarTexto = false }) {
  const token = PRIORIDAD_TOKEN(nombre);
  const nivel = token === "urgente" || token === "alta" ? 3 : token === "media" ? 2 : 1;

  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
      <Box
        component="span"
        aria-hidden="true"
        sx={(theme) => ({
          display: "inline-flex",
          alignItems: "flex-end",
          gap: "2px",
          height: 10,
          color: theme.palette.priority[token].main,
        })}
      >
        {[3, 6, 9].map((altura, indice) => (
          <Box
            key={altura}
            component="span"
            sx={{
              width: 2,
              height: altura,
              borderRadius: "1px",
              backgroundColor: "currentColor",
              opacity: indice < nivel ? 1 : 0.26,
            }}
          />
        ))}
      </Box>
      {mostrarTexto && (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {nombre}
        </Typography>
      )}
    </Box>
  );
}

export function TagChip({ nombre, color }) {
  return (
    <Box
      component="span"
      sx={(theme) => ({
        display: "inline-flex",
        alignItems: "center",
        height: 20,
        px: "7px",
        borderRadius: "5px",
        backgroundColor: alpha(color || theme.palette.primary.main, theme.palette.mode === "dark" ? 0.16 : 0.09),
        color: color || theme.palette.primary.main,
        fontSize: "0.6875rem",
        fontWeight: 500,
        whiteSpace: "nowrap",
        maxWidth: 170,
        overflow: "hidden",
        textOverflow: "ellipsis",
      })}
    >
      {nombre}
    </Box>
  );
}

export function UserChip({ persona, tamano = 24, conRol = false, sx = {} }) {
  if (!persona) {
    return (
      <Typography variant="caption" sx={{ color: "text.disabled" }}>
        Sin asignar
      </Typography>
    );
  }

  const tono = tonoAvatar(persona.id);

  return (
    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.875, minWidth: 0, ...sx }}>
      <Avatar
        src={persona.avatar || undefined}
        alt={persona.nombre ?? "Usuario"}
        sx={(theme) => ({
          width: tamano,
          height: tamano,
          fontSize: tamano <= 24 ? "0.625rem" : "0.6875rem",
          fontWeight: 600,
          backgroundColor: theme.palette.soft[tono].bg,
          color: theme.palette.soft[tono].fg,
        })}
      >
        {persona.iniciales}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontSize: "0.8125rem",
            color: "text.primary",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {persona.nombre}
        </Typography>
        {conRol && persona.rol && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {persona.rol}
          </Typography>
        )}
      </Box>
    </Box>
  );
}

/* -------------------------------- Búsqueda --------------------------------- */

export function SearchField({ valor, onChange, placeholder = "Buscar", ancho = 260, inputRef }) {
  return (
    <TextField
      inputRef={inputRef}
      size="small"
      value={valor}
      onChange={(evento) => onChange(evento.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      slotProps={{
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchRoundedIcon sx={{ fontSize: 16, color: "text.disabled" }} />
            </InputAdornment>
          ),
        },
      }}
      sx={{ width: ancho }}
    />
  );
}

/* --------------------------- Select con búsqueda --------------------------- */

const normalizarBusqueda = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const OPCION_VACIA = { __vacia: true };

/**
 * Select con búsqueda para catálogos largos (clientes, categorías, agentes).
 * Conserva el aspecto del resto de los campos y filtra sin distinguir acentos.
 */
export function SelectBuscable({
  etiqueta,
  opciones = [],
  valor,
  onChange,
  obtenerEtiqueta = (opcion) => opcion?.nombre ?? "",
  obtenerValor = (opcion) => opcion?.id,
  permitirVacio = false,
  textoVacio = "Sin asignar",
  placeholder = "Buscar…",
  disabled = false,
  error = false,
  helperText,
  autoFocus = false,
  fullWidth = true,
  sx,
}) {
  const etiquetaDe = (opcion) => (opcion?.__vacia ? textoVacio : obtenerEtiqueta(opcion));
  const valorDe = (opcion) => (opcion?.__vacia ? "" : obtenerValor(opcion));

  const lista = permitirVacio ? [OPCION_VACIA, ...opciones] : opciones;

  const seleccionada =
    lista.find((opcion) => String(valorDe(opcion)) === String(valor ?? "")) ?? null;

  const filtrar = (base, { inputValue }) => {
    const terminos = normalizarBusqueda(inputValue).split(/\s+/).filter(Boolean);
    const candidatos = base.filter((opcion) => !opcion?.__vacia);

    const coincidencias = terminos.length
      ? candidatos.filter((opcion) => {
          const texto = normalizarBusqueda(etiquetaDe(opcion));

          return terminos.every((termino) => texto.includes(termino));
        })
      : candidatos;

    return permitirVacio ? [OPCION_VACIA, ...coincidencias] : coincidencias;
  };

  return (
    <Autocomplete
      options={lista}
      value={seleccionada}
      onChange={(evento, nueva) => onChange(nueva ? valorDe(nueva) : "")}
      getOptionLabel={etiquetaDe}
      isOptionEqualToValue={(opcion, seleccion) => String(valorDe(opcion)) === String(valorDe(seleccion))}
      filterOptions={filtrar}
      disabled={disabled}
      fullWidth={fullWidth}
      openOnFocus
      autoHighlight
      disableClearable={!permitirVacio}
      noOptionsText="Sin coincidencias"
      sx={sx}
      slotProps={{
        paper: {
          sx: (theme) => ({
            mt: 0.5,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 8,
            boxShadow: "none",
            "& .MuiAutocomplete-option": { minHeight: 32, fontSize: "0.8125rem" },
          }),
        },
        listbox: { sx: { maxHeight: 280, py: 0.5 } },
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={etiqueta}
          size="small"
          placeholder={seleccionada ? undefined : placeholder}
          error={error}
          helperText={helperText}
          autoFocus={autoFocus}
        />
      )}
    />
  );
}

/* --------------------------------- Tabla ----------------------------------- */

export function DataTable({
  columnas,
  filas,
  cargando = false,
  vacio = "Sin registros",
  descripcionVacio,
  onRowClick,
  densa = false,
  footer,
}) {
  return (
    <Box>
      <Table size="small" sx={{ tableLayout: "fixed" }}>
        <TableHead>
          <TableRow>
            {columnas.map((columna, indice) => (
              <TableCell
                key={columna.clave ?? indice}
                align={columna.alinear ?? "left"}
                sx={{
                  width: columna.ancho,
                  borderBottom: 1,
                  borderColor: "divider",
                  py: densa ? 0.75 : 1,
                  px: 2,
                  fontSize: "0.6875rem",
                  fontWeight: 600,
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                  color: "text.disabled",
                  whiteSpace: "nowrap",
                }}
              >
                {columna.etiqueta}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>

        <TableBody>
          {cargando &&
            Array.from({ length: 5 }).map((_, indice) => (
              <TableRow key={`cargando-${indice}`}>
                {columnas.map((columna, posicion) => (
                  <TableCell key={posicion} sx={{ borderColor: "divider", px: 2, py: 1.25 }}>
                    <Skeleton variant="text" height={18} />
                  </TableCell>
                ))}
              </TableRow>
            ))}

          {!cargando &&
            filas.map((fila, indice) => (
              <TableRow
                key={fila.id ?? indice}
                hover={Boolean(onRowClick)}
                onClick={onRowClick ? () => onRowClick(fila) : undefined}
                sx={{
                  cursor: onRowClick ? "pointer" : "default",
                  "&:last-of-type td": { borderBottom: 0 },
                }}
              >
                {columnas.map((columna, posicion) => (
                  <TableCell
                    key={columna.clave ?? posicion}
                    align={columna.alinear ?? "left"}
                    sx={{
                      borderColor: "divider",
                      px: 2,
                      py: densa ? 0.875 : 1.25,
                      fontSize: "0.8125rem",
                      color: "text.primary",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {columna.render ? columna.render(fila) : fila[columna.clave]}
                  </TableCell>
                ))}
              </TableRow>
            ))}
        </TableBody>
      </Table>

      {!cargando && filas.length === 0 && (
        <EmptyState titulo={vacio} descripcion={descripcionVacio} />
      )}

      {footer}
    </Box>
  );
}

export function PaginationBar({ pagina, porPagina, total, onCambiar }) {
  const desde = total === 0 ? 0 : (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, total);
  const paginas = Math.max(1, Math.ceil(total / porPagina));

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
        px: 2,
        py: 1,
        borderTop: 1,
        borderColor: "divider",
      }}
    >
      <Typography variant="caption" sx={{ color: "text.secondary" }}>
        {desde}–{hasta} de {total}
      </Typography>
      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        <IconButton
          size="small"
          disabled={pagina <= 1}
          onClick={() => onCambiar(pagina - 1)}
          aria-label="Página anterior"
        >
          <ChevronLeftRoundedIcon sx={{ fontSize: 17 }} />
        </IconButton>
        <Typography variant="caption" sx={{ color: "text.secondary", minWidth: 54, textAlign: "center" }}>
          {pagina} / {paginas}
        </Typography>
        <IconButton
          size="small"
          disabled={pagina >= paginas}
          onClick={() => onCambiar(pagina + 1)}
          aria-label="Página siguiente"
        >
          <ChevronRightRoundedIcon sx={{ fontSize: 17 }} />
        </IconButton>
      </Box>
    </Box>
  );
}

/* -------------------------------- Diálogos --------------------------------- */

export function FormDialog({
  abierto,
  titulo,
  descripcion,
  onCerrar,
  onGuardar,
  guardando = false,
  error = null,
  children,
  textoGuardar = "Guardar",
  ancho = 460,
}) {
  return (
    <Dialog
      open={abierto}
      onClose={guardando ? undefined : onCerrar}
      aria-labelledby="form-dialog-titulo"
      slotProps={{ paper: { sx: { width: ancho, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Typography id="form-dialog-titulo" variant="h3">
          {titulo}
        </Typography>
        {descripcion && (
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
            {descripcion}
          </Typography>
        )}
      </Box>
      <Divider />
      <DialogContent sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.75 }}>
        {children}
        {error && <Aviso>{error}</Aviso>}
      </DialogContent>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={onCerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={onGuardar} disabled={guardando}>
          {guardando ? "Guardando…" : textoGuardar}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function ConfirmDialog({
  abierto,
  titulo,
  mensaje,
  onCerrar,
  onConfirmar,
  guardando = false,
  textoConfirmar = "Confirmar",
  peligro = false,
}) {
  return (
    <Dialog
      open={abierto}
      onClose={onCerrar}
      aria-labelledby="confirm-dialog-titulo"
      slotProps={{ paper: { sx: { width: 400, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ p: 2.5 }}>
        <Typography id="confirm-dialog-titulo" variant="h3" sx={{ mb: 0.5 }}>
          {titulo}
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          {mensaje}
        </Typography>
      </Box>
      <Divider />
      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={onCerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={onConfirmar}
          disabled={guardando}
          sx={
            peligro
              ? (theme) => ({
                  backgroundColor: theme.palette.priority.urgente.main,
                  "&:hover": { backgroundColor: theme.palette.priority.urgente.main, opacity: 0.9 },
                })
              : undefined
          }
        >
          {guardando ? "Procesando…" : textoConfirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/* --------------------------------- Campo ----------------------------------- */

export function Campo({ etiqueta, children, ayuda }) {
  return (
    <Box>
      <Typography variant="overline" sx={{ color: "text.disabled", display: "block", mb: 0.25 }}>
        {etiqueta}
      </Typography>
      {children ?? <Typography variant="body2">—</Typography>}
      {ayuda && (
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {ayuda}
        </Typography>
      )}
    </Box>
  );
}

export function BarraSimple({ valor, total, color }) {
  const porcentaje = total > 0 ? Math.min(100, Math.round((valor / total) * 100)) : 0;

  return (
    <Box
      sx={(theme) => ({
        height: 6,
        borderRadius: 999,
        backgroundColor: alpha(theme.palette.text.primary, theme.palette.mode === "dark" ? 0.1 : 0.06),
        overflow: "hidden",
      })}
    >
      <Box
        sx={(theme) => ({
          height: "100%",
          width: `${porcentaje}%`,
          borderRadius: 999,
          backgroundColor: color || theme.palette.primary.main,
        })}
      />
    </Box>
  );
}

export function TooltipTexto({ titulo, children }) {
  return (
    <Tooltip title={titulo} arrow>
      <Box component="span" sx={{ display: "inline-flex", minWidth: 0 }}>
        {children}
      </Box>
    </Tooltip>
  );
}
