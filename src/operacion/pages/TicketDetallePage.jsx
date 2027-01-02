import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Radio,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import GroupAddRoundedIcon from "@mui/icons-material/GroupAddRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AttachFileRoundedIcon from "@mui/icons-material/AttachFileRounded";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import LockRoundedIcon from "@mui/icons-material/LockRounded";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";

import { useAuth } from "../../auth/context/AuthContext";
import {
  agentesDisponibles,
  asignarEtiqueta,
  asignarResponsables,
  cambiarEstadoTicket,
  eliminarTicket,
  enviarMensaje,
  listarEstados,
  listarEtiquetas,
  listarEtiquetasDeTicket,
  listarMediosTicket,
  liberarTicket,
  ocultarTicket,
  restaurarTicket,
  listarMensajes,
  obtenerBitacora,
  obtenerTicket,
  quitarEtiqueta,
  resolverTicket,
  subirAdjunto,
  tomarTicket,
} from "../services/api";
import { ROLES, normalizarRol } from "../services/adapters";
import { mensajeError, useAsyncData } from "../hooks/useAsyncData";
import MediaUploader from "../components/MediaUploader";
import BotonCopiarMarkdown from "../components/BotonCopiarMarkdown";
import EditarTicketDialog from "../components/EditarTicketDialog";
import { construirMarkdownTicket } from "../services/markdownTicket";
import Markdown from "../../components/Markdown";
import { tipoDeMedia } from "../../modules/tickets/media";
import {
  Aviso,
  Campo,
  ConfirmDialog,
  Panel,
  PriorityBars,
  StatusPill,
  TagChip,
  UserChip,
  fechaCorta,
  fechaHora,
  tonoAvatar,
} from "../ui/kit";

const cargarDetalle = (id) => async () => {
  const ticket = await obtenerTicket(id);

  if (!ticket) return null;

  const [mensajes, estados, agentes, catalogoEtiquetas, etiquetasTicket, bitacora] =
    await Promise.all([
      listarMensajes(id).catch(() => []),
      listarEstados().catch(() => []),
      agentesDisponibles(id).catch(() => []),
      listarEtiquetas().catch(() => []),
      listarEtiquetasDeTicket(id).catch(() => []),
      obtenerBitacora(id).catch(() => null),
    ]);

  return {
    ticket,
    mensajes,
    estados,
    agentes,
    catalogoEtiquetas,
    etiquetasTicket,
    bitacora,
  };
};

const inicialesAutor = (nombre) =>
  String(nombre ?? "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");

function Mensaje({ mensaje }) {
  const tono = tonoAvatar(mensaje.autor.length);

  return (
    <Box sx={{ display: "flex", gap: 1.25, py: 1.5 }}>
      <Avatar
        sx={(theme) => ({
          width: 26,
          height: 26,
          fontSize: "0.625rem",
          fontWeight: 600,
          backgroundColor: theme.palette.soft[tono].bg,
          color: theme.palette.soft[tono].fg,
          flexShrink: 0,
        })}
      >
        {inicialesAutor(mensaje.autor)}
      </Avatar>

      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography sx={{ fontSize: "0.8125rem", fontWeight: 600 }}>{mensaje.autor}</Typography>
          <Typography variant="caption" sx={{ color: "text.disabled" }}>
            {fechaHora(mensaje.createdAt)}
          </Typography>
          <Box
            component="span"
            sx={(theme) => ({
              display: "inline-flex",
              alignItems: "center",
              gap: 0.375,
              px: 0.625,
              height: 18,
              borderRadius: "4px",
              fontSize: "0.625rem",
              fontWeight: 500,
              backgroundColor: mensaje.esInterno
                ? alpha(theme.palette.priority.alta.main, 0.12)
                : theme.palette.surface.subtle,
              color: mensaje.esInterno ? theme.palette.priority.alta.main : theme.palette.text.secondary,
            })}
          >
            {mensaje.esInterno ? <LockRoundedIcon sx={{ fontSize: 11 }} /> : <PublicRoundedIcon sx={{ fontSize: 11 }} />}
            {mensaje.esInterno ? "Interno" : "Público"}
          </Box>
        </Box>

        <Markdown sx={{ mt: 0.5, color: mensaje.esSistema ? "text.secondary" : "text.primary" }}>
          {mensaje.mensaje}
        </Markdown>

        {mensaje.adjuntos.length > 0 && (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 0.75 }}>
            {mensaje.adjuntos.map((adjunto) => {
              const tipo = tipoDeMedia(adjunto);
              const url = adjunto.url ?? adjunto.download_url ?? undefined;
              const nombre =
                adjunto.nombre_archivo ??
                adjunto.nombre ??
                adjunto.archivo ??
                adjunto.file_name ??
                "Adjunto";

              /*
               * Imagen, video y audio se previsualizan en la conversación;
               * cualquier otro formato queda como enlace de descarga.
               */
              if (tipo === "imagen" && url) {
                return (
                  <Box
                    key={adjunto.id}
                    component="a"
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    sx={{ display: "block", lineHeight: 0 }}
                  >
                    <Box
                      component="img"
                      src={url}
                      alt={nombre}
                      loading="lazy"
                      sx={{
                        display: "block",
                        width: 180,
                        maxWidth: "100%",
                        maxHeight: 140,
                        objectFit: "cover",
                        borderRadius: "6px",
                        border: 1,
                        borderColor: "divider",
                      }}
                    />
                  </Box>
                );
              }

              if (tipo === "video" && url) {
                return (
                  <Box
                    key={adjunto.id}
                    component="video"
                    src={url}
                    controls
                    playsInline
                    preload="metadata"
                    sx={{
                      display: "block",
                      width: 240,
                      maxWidth: "100%",
                      maxHeight: 160,
                      borderRadius: "6px",
                      border: 1,
                      borderColor: "divider",
                      backgroundColor: "#000000",
                    }}
                  />
                );
              }

              if (tipo === "audio" && url) {
                return (
                  <Box
                    key={adjunto.id}
                    component="audio"
                    src={url}
                    controls
                    preload="metadata"
                    sx={{ display: "block", width: 240, maxWidth: "100%" }}
                  />
                );
              }

              return (
                <Box
                  key={adjunto.id}
                  component="a"
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  sx={(theme) => ({
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: "6px",
                    px: 0.75,
                    py: 0.375,
                    fontSize: "0.6875rem",
                    color: theme.palette.text.secondary,
                    textDecoration: "none",
                    "&:hover": { color: theme.palette.text.primary },
                  })}
                >
                  <AttachFileRoundedIcon sx={{ fontSize: 13 }} />
                  {nombre}
                </Box>
              );
            })}
          </Box>
        )}
      </Box>
    </Box>
  );
}

function DialogoAsignar({
  abierto,
  onCerrar,
  usuarios,
  asignados,
  ocupado,
  onGuardar,
}) {
  const [busqueda, setBusqueda] = useState("");
  const [seleccion, setSeleccion] = useState(() =>
    (asignados ?? []).map((asignado) => Number(asignado.id)),
  );
  const [principal, setPrincipal] = useState(() => {
    const ids = (asignados ?? []).map((asignado) => Number(asignado.id));
    const elegido = (asignados ?? []).find((asignado) => asignado.principal)?.id;

    return Number(elegido ?? ids[0] ?? 0) || null;
  });

  const filtrados = usuarios.filter((usuario) => {
    const texto = `${usuario.name ?? usuario.nombre ?? ""} ${usuario.email ?? ""}`
      .toLowerCase()
      .trim();

    return texto.includes(busqueda.trim().toLowerCase());
  });

  const alternar = (id) => {
    setSeleccion((actual) => {
      const existe = actual.includes(id);

      if (existe) {
        const siguiente = actual.filter((item) => item !== id);

        setPrincipal((actualPrincipal) =>
          Number(actualPrincipal) === id ? siguiente[0] ?? null : actualPrincipal,
        );

        return siguiente;
      }

      setPrincipal((actualPrincipal) => actualPrincipal ?? id);

      return [...actual, id];
    });
  };

  return (
    <Dialog open={abierto} onClose={onCerrar} fullWidth maxWidth="sm">
      <DialogTitle>Asignar responsables</DialogTitle>

      <DialogContent dividers>
        <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 1 }}>
          Puedes asignar a administradores, supervisores y agentes. El principal aparece en el
          tablero y recibe el aviso por correo.
        </Typography>

        <TextField
          size="small"
          fullWidth
          placeholder="Buscar por nombre o correo"
          value={busqueda}
          onChange={(evento) => setBusqueda(evento.target.value)}
          sx={{ mb: 1 }}
        />

        <List dense disablePadding sx={{ maxHeight: 320, overflowY: "auto" }}>
          {filtrados.length === 0 && (
            <Typography variant="body2" sx={{ p: 2, color: "text.secondary" }}>
              Sin usuarios disponibles.
            </Typography>
          )}

          {filtrados.map((usuario) => {
            const id = Number(usuario.id);
            const marcado = seleccion.includes(id);

            return (
              <ListItemButton key={id} onClick={() => alternar(id)} sx={{ borderRadius: 1 }}>
                <Checkbox edge="start" checked={marcado} tabIndex={-1} disableRipple />

                <ListItemText
                  primary={usuario.name ?? usuario.nombre ?? "Usuario"}
                  secondary={
                    ROLES[normalizarRol(usuario.company_role ?? usuario.role)] ?? "Sin rol"
                  }
                />

                {marcado && (
                  <Tooltip title="Responsable principal">
                    <Radio
                      checked={Number(principal) === id}
                      onClick={(evento) => {
                        evento.stopPropagation();
                        setPrincipal(id);
                      }}
                      size="small"
                    />
                  </Tooltip>
                )}
              </ListItemButton>
            );
          })}
        </List>
      </DialogContent>

      <DialogActions>
        <Button onClick={onCerrar} disabled={ocupado}>
          Cancelar
        </Button>

        <Button
          variant="contained"
          disabled={ocupado || seleccion.length === 0}
          onClick={() => onGuardar(seleccion, principal)}
        >
          Guardar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Detalle del ticket: mensajes, estado, responsable y etiquetas reales. */
export default function TicketDetallePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { datos, cargando, error, recargar } = useAsyncData(cargarDetalle(id), [id]);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState(null);
  const [menuEstado, setMenuEstado] = useState(null);
  const [dialogoAsignar, setDialogoAsignar] = useState(false);
  const [dialogoEditar, setDialogoEditar] = useState(false);
  const [menuEtiquetas, setMenuEtiquetas] = useState(null);
  const [menuAcciones, setMenuAcciones] = useState(null);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [adjuntos, setAdjuntos] = useState([]);
  const [visibilidad, setVisibilidad] = useState("public");

  const rol = normalizarRol(user?.company_role || user?.role);
  const gestiona = rol === "admin" || rol === "supervisor";

  const ticket = datos?.ticket ?? null;
  const mensajes = datos?.mensajes ?? [];
  const estados = datos?.estados ?? [];
  const agentes = datos?.agentes ?? [];
  const etiquetasTicket = useMemo(() => datos?.etiquetasTicket ?? [], [datos]);
  const catalogoEtiquetas = useMemo(() => datos?.catalogoEtiquetas ?? [], [datos]);
  const bitacora = datos?.bitacora;
  const avisosBitacora = bitacora?.notificaciones ?? [];
  const historialBitacora = bitacora?.historial ?? [];

  const etiquetasDisponibles = useMemo(
    () =>
      catalogoEtiquetas.filter(
        (etiqueta) => !etiquetasTicket.some((asignada) => asignada.id === etiqueta.id),
      ),
    [catalogoEtiquetas, etiquetasTicket],
  );

  const ejecutar = async (accion, mensajeExito) => {
    setOcupado(true);
    setAviso(null);

    try {
      await accion();
      if (mensajeExito) setAviso(mensajeExito);
      recargar();

      return true;
    } catch (fallo) {
      setAviso(mensajeError(fallo, "La acción no se pudo completar."));

      return false;
    } finally {
      setOcupado(false);
    }
  };

  const enviar = async () => {
    const texto = mensaje.trim();
    const pendientes = [...adjuntos];

    if (texto.length === 0 && pendientes.length === 0) return;

    setMensaje("");
    setAdjuntos([]);

    await ejecutar(async () => {
      const creado = await enviarMensaje(id, {
        message: texto,
        visibility: visibilidad,
      });

      const messageId = creado?.id;

      /*
       * Cada adjunto se sube contra el mensaje recién creado. Si uno falla se
       * detiene el envío, pero los archivos previos quedan guardados en Drive.
       */
      if (messageId) {
        for (const archivo of pendientes) {
          await subirAdjunto(id, messageId, archivo);
        }
      }
    }, "Mensaje enviado.");
  };

  if (cargando) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="body2" sx={{ color: "text.secondary" }}>
          Cargando ticket…
        </Typography>
      </Box>
    );
  }

  if (error || !ticket) {
    return (
      <Box sx={{ p: 3 }}>
        <Aviso>{error ?? "El ticket no existe o no tienes acceso."}</Aviso>
        <Button sx={{ mt: 1.5 }} variant="outlined" onClick={() => navigate("/mis-tickets")}>
          Volver a mis tickets
        </Button>
      </Box>
    );
  }

  const cerrado = /resuelt|cerrad|finaliz/i.test(ticket.estado);
  const esResponsable = Number(ticket.responsableId) === Number(user?.id);

  const asignados = ticket.asignados ?? [];
  const asignadosOrdenados = [...asignados].sort(
    (a, b) => Number(b.principal) - Number(a.principal),
  );

  const abrirAsignacion = () => setDialogoAsignar(true);

  const guardarAsignacion = async (ids, principalId) => {
    const guardado = await ejecutar(
      () => asignarResponsables(id, ids, principalId),
      ids.length === 1 ? "Responsable asignado." : "Responsables asignados.",
    );

    if (guardado) setDialogoAsignar(false);
  };

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
        <IconButton size="small" onClick={() => navigate(-1)} aria-label="Volver">
          <ArrowBackRoundedIcon sx={{ fontSize: 18 }} />
        </IconButton>
        <Typography sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
          {ticket.folio}
        </Typography>
        <StatusPill nombre={ticket.estado} color={ticket.estadoColor} />
      </Box>

      <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2, flexWrap: "wrap" }}>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="h1" sx={{ fontSize: "1.25rem", mb: 0.5 }}>
            {ticket.titulo}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Creado por {ticket.creador?.nombre ?? "—"} · {fechaHora(ticket.createdAt)} ·{" "}
            {ticket.sistema ?? "Sin categoría"} / {ticket.categoria ?? "Sin sección"}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          {gestiona && !cerrado && (
            <Button
              variant="contained"
              size="small"
              startIcon={<GroupAddRoundedIcon />}
              disabled={ocupado}
              onClick={abrirAsignacion}
            >
              Asignar
            </Button>
          )}

          {gestiona && (
            <Button
              variant="outlined"
              size="small"
              startIcon={<EditRoundedIcon />}
              disabled={ocupado}
              onClick={() => setDialogoEditar(true)}
            >
              Editar
            </Button>
          )}

          {!ticket.responsable && rol === "agent" && (
            <Button variant="outlined" size="small" disabled={ocupado} onClick={() => ejecutar(() => tomarTicket(id))}>
              Tomar ticket
            </Button>
          )}

          {!esResponsable && rol === "agent" && !cerrado && (
            ticket.oculto ? (
              <Button
                variant="text"
                size="small"
                disabled={ocupado}
                onClick={() => ejecutar(() => restaurarTicket(id), "El ticket volvió a tu bandeja.")}
              >
                Restaurar en mi bandeja
              </Button>
            ) : (
              <Button
                variant="text"
                size="small"
                disabled={ocupado}
                onClick={() => ejecutar(() => ocultarTicket(id), "Ticket oculto de tu bandeja. Solo tú dejas de verlo.")}
              >
                Quitar de mi bandeja
              </Button>
            )
          )}

          {esResponsable && !cerrado && (
            <Button variant="text" size="small" disabled={ocupado} onClick={() => setConfirmarSalida(true)}>
              Removerme del ticket
            </Button>
          )}

          {!cerrado && (
            <Button
              variant="outlined"
              size="small"
              disabled={ocupado}
              onClick={() => ejecutar(() => resolverTicket(id))}
            >
              Resolver
            </Button>
          )}

          {gestiona && (
            <Button
              variant="contained"
              size="small"
              disabled={ocupado}
              onClick={(evento) => setMenuEstado(evento.currentTarget)}
            >
              Cambiar estado
            </Button>
          )}

          <IconButton size="small" onClick={(evento) => setMenuAcciones(evento.currentTarget)} aria-label="Más acciones">
            <MoreHorizRoundedIcon sx={{ fontSize: 18 }} />
          </IconButton>
        </Box>
      </Box>

      {aviso && (
        <Box sx={{ mt: 1.5 }}>
          <Aviso>{aviso}</Aviso>
        </Box>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 320px" },
          gap: 2,
          mt: 2.5,
          alignItems: "start",
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <Panel>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
              <Typography variant="overline" sx={{ color: "text.disabled" }}>
                Descripción
              </Typography>
              <BotonCopiarMarkdown
                contenido={construirMarkdownTicket(ticket, mensajes)}
                disabled={!ticket.descripcion?.trim()}
                resolverContenido={async () => {
                  // Enlaces de un día para que sirvan cuando el Markdown se
                  // pegue en el agente, no los 30 minutos del panel.
                  const medios = await listarMediosTicket(ticket.folio);

                  // El endpoint ya devuelve los adjuntos del ticket y de sus
                  // mensajes: no se pasan los mensajes para no duplicarlos.
                  return construirMarkdownTicket({ ...ticket, adjuntos: medios });
                }}
              />
            </Box>
            {ticket.descripcion?.trim() ? (
              <Markdown sx={{ mt: 0.75 }}>{ticket.descripcion}</Markdown>
            ) : (
              <Typography variant="body2" sx={{ mt: 0.75, color: "text.disabled" }}>
                Sin descripción.
              </Typography>
            )}
          </Panel>

          <Panel sinPadding>
            <Box sx={{ px: 2, py: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Typography variant="h5">Conversación</Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                {mensajes.length} mensajes
              </Typography>
            </Box>
            <Divider />

            <Box sx={{ px: 2, maxHeight: 420, overflowY: "auto" }}>
              {mensajes.length === 0 ? (
                <Typography variant="caption" sx={{ color: "text.disabled", display: "block", py: 3, textAlign: "center" }}>
                  Todavía no hay mensajes en este ticket.
                </Typography>
              ) : (
                mensajes.map((item, indice) => (
                  <Box key={item.id}>
                    {indice > 0 && <Divider />}
                    <Mensaje mensaje={item} />
                  </Box>
                ))
              )}
            </Box>

            <Divider />
            <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.25 }}>
              <MediaUploader
                archivos={adjuntos}
                onChange={setAdjuntos}
                disabled={ocupado}
              />

              <TextField
                multiline
                minRows={2}
                size="small"
                placeholder="Escribe una respuesta…"
                value={mensaje}
                onChange={(evento) => setMensaje(evento.target.value)}
              />
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                <ToggleButtonGroup
                  size="small"
                  exclusive
                  value={visibilidad}
                  onChange={(_, valor) => valor && setVisibilidad(valor)}
                  sx={{ "& .MuiToggleButton-root": { px: 1, py: 0.25, fontSize: "0.6875rem", textTransform: "none" } }}
                >
                  <ToggleButton value="public">
                    <PublicRoundedIcon sx={{ fontSize: 13, mr: 0.5 }} /> Público
                  </ToggleButton>
                  <ToggleButton value="private">
                    <LockRoundedIcon sx={{ fontSize: 13, mr: 0.5 }} /> Interno
                  </ToggleButton>
                </ToggleButtonGroup>

                <Button
                  variant="contained"
                  size="small"
                  startIcon={<SendRoundedIcon sx={{ fontSize: 15 }} />}
                  disabled={
                    ocupado || (mensaje.trim().length === 0 && adjuntos.length === 0)
                  }
                  onClick={enviar}
                >
                  Enviar
                </Button>
              </Box>
            </Box>
          </Panel>
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <Panel>
            <Typography variant="h5" sx={{ mb: 1.5 }}>
              Detalle
            </Typography>
            <Box sx={{ display: "grid", gap: 1.5 }}>
              <Campo etiqueta="Responsable">
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, alignItems: "center" }}>
                  {asignadosOrdenados.length === 0 && (
                    <Typography variant="caption" sx={{ color: "text.disabled" }}>
                      Sin asignar
                    </Typography>
                  )}

                  {asignadosOrdenados.map((asignado) => (
                    <Box
                      key={asignado.id}
                      sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
                    >
                      <UserChip persona={asignado} tamano={24} />

                      {asignado.principal && (
                        <Chip
                          label="Principal"
                          size="small"
                          sx={{ height: 18, fontSize: "0.625rem" }}
                        />
                      )}
                    </Box>
                  ))}

                  {gestiona && (
                    <Button size="small" onClick={abrirAsignacion} sx={{ minWidth: 0 }}>
                      {asignadosOrdenados.length > 0 ? "Editar" : "Asignar"}
                    </Button>
                  )}
                </Box>
              </Campo>

              <Campo etiqueta="Prioridad">
                <PriorityBars nombre={ticket.prioridad} mostrarTexto />
              </Campo>

              <Campo etiqueta="Fecha final de entrega">
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                  <Typography
                    variant="body2"
                    sx={(theme) => ({
                      color:
                        ticket.venceEstado === "overdue"
                          ? theme.palette.priority.urgente.main
                          : theme.palette.text.primary,
                    })}
                  >
                    {ticket.vence ? fechaCorta(ticket.vence) : "Sin fecha"}
                    {ticket.vence && ticket.venceEtiqueta ? ` · ${ticket.venceEtiqueta}` : ""}
                  </Typography>

                  {gestiona && (
                    <Button size="small" onClick={() => setDialogoEditar(true)} sx={{ minWidth: 0 }}>
                      Editar
                    </Button>
                  )}
                </Box>
              </Campo>

              <Campo etiqueta="Cliente">
                <Typography variant="body2">{ticket.cliente ?? "—"}</Typography>
              </Campo>

              <Campo etiqueta="Origen">
                <Typography variant="body2" sx={{ textTransform: "capitalize" }}>
                  {ticket.origen}
                </Typography>
              </Campo>
            </Box>
          </Panel>

          <Panel>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.25 }}>
              <Typography variant="h5">Etiquetas</Typography>
              {gestiona && (
                <Tooltip title="Agregar etiqueta">
                  <IconButton
                    size="small"
                    onClick={(evento) => setMenuEtiquetas(evento.currentTarget)}
                    aria-label="Agregar etiqueta"
                  >
                    <AddRoundedIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </Tooltip>
              )}
            </Box>

            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
              {etiquetasTicket.length === 0 && (
                <Typography variant="caption" sx={{ color: "text.disabled" }}>
                  Sin etiquetas.
                </Typography>
              )}
              {etiquetasTicket.map((etiqueta) => (
                <Box key={etiqueta.id} sx={{ display: "inline-flex", alignItems: "center", gap: 0.25 }}>
                  <TagChip nombre={etiqueta.nombre} color={etiqueta.color} />
                  {gestiona && (
                    <IconButton
                      size="small"
                      aria-label={`Quitar ${etiqueta.nombre}`}
                      disabled={ocupado}
                      onClick={() => ejecutar(() => quitarEtiqueta(id, etiqueta.id))}
                      sx={{ p: 0.25 }}
                    >
                      <CloseRoundedIcon sx={{ fontSize: 12 }} />
                    </IconButton>
                  )}
                </Box>
              ))}
            </Box>
          </Panel>

          {gestiona && (
            <Panel>
              <Typography variant="h5" sx={{ mb: 0.25 }}>
                Bitácora
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Avisos enviados y cambios registrados
              </Typography>

              <Box sx={{ mt: 1.25, maxHeight: 280, overflowY: "auto" }}>
                {avisosBitacora.length === 0 && historialBitacora.length === 0 && (
                  <Typography variant="caption" sx={{ color: "text.disabled" }}>
                    Sin registros todavía.
                  </Typography>
                )}

                {avisosBitacora.map((aviso) => (
                  <Box
                    key={`aviso-${aviso.id}`}
                    sx={{ py: 1, borderTop: 1, borderColor: "divider" }}
                  >
                    <Typography variant="body2" sx={{ fontWeight: 500 }}>
                      {aviso.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block" }}
                    >
                      {aviso.correo ?? aviso.destinatario ?? "—"} · {fechaHora(aviso.created_at)}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: aviso.read_at ? "success.main" : "text.disabled" }}
                    >
                      {aviso.read_at ? "Leída" : "Pendiente de lectura"}
                    </Typography>
                  </Box>
                ))}

                {historialBitacora.map((cambio) => (
                  <Box
                    key={`cambio-${cambio.id}`}
                    sx={{ py: 1, borderTop: 1, borderColor: "divider" }}
                  >
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: "block" }}
                    >
                      {cambio.usuario ?? "Sistema"} · {fechaHora(cambio.created_at)}
                    </Typography>
                    <Typography variant="body2">
                      {cambio.campo_modificado}: {cambio.valor_anterior ?? "—"} →{" "}
                      {cambio.valor_nuevo ?? "—"}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Panel>
          )}
          {ticket.adjuntos.length > 0 && (
            <Panel>
              <Typography variant="h5" sx={{ mb: 1 }}>
                Adjuntos
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75 }}>
                {ticket.adjuntos.map((adjunto) => (
                  <Box
                    key={adjunto.id}
                    component="a"
                    href={adjunto.download_url ?? adjunto.url ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                      fontSize: "0.75rem",
                      color: "text.secondary",
                      textDecoration: "none",
                      "&:hover": { color: "text.primary" },
                    }}
                  >
                    <AttachFileRoundedIcon sx={{ fontSize: 14 }} />
                    {adjunto.nombre ?? adjunto.archivo ?? "Adjunto"}
                  </Box>
                ))}
              </Box>
            </Panel>
          )}
        </Box>
      </Box>

      {dialogoAsignar && (
        <DialogoAsignar
          abierto={dialogoAsignar}
          onCerrar={() => setDialogoAsignar(false)}
          usuarios={agentes}
          asignados={asignados}
          ocupado={ocupado}
          onGuardar={guardarAsignacion}
        />
      )}

      {dialogoEditar && (
        <EditarTicketDialog
          abierto={dialogoEditar}
          ticket={ticket}
          estados={estados}
          agentes={agentes}
          catalogoEtiquetas={catalogoEtiquetas}
          etiquetasTicket={etiquetasTicket}
          onCerrar={() => setDialogoEditar(false)}
          onGuardado={(mensaje) => {
            setDialogoEditar(false);
            setAviso(mensaje ?? null);
            recargar();
          }}
          onRecargar={recargar}
        />
      )}

      <Menu anchorEl={menuEstado} open={Boolean(menuEstado)} onClose={() => setMenuEstado(null)}>
        {estados.map((estado) => (
          <MenuItem
            key={estado.id}
            selected={estado.id === ticket.estadoId}
            onClick={() => {
              setMenuEstado(null);
              ejecutar(() => cambiarEstadoTicket(id, estado.id));
            }}
          >
            <StatusPill nombre={estado.nombre} color={estado.color} compacto />
          </MenuItem>
        ))}
      </Menu>

      <Menu anchorEl={menuEtiquetas} open={Boolean(menuEtiquetas)} onClose={() => setMenuEtiquetas(null)}>
        {etiquetasDisponibles.length === 0 && <MenuItem disabled>No hay más etiquetas</MenuItem>}
        {etiquetasDisponibles.map((etiqueta) => (
          <MenuItem
            key={etiqueta.id}
            onClick={() => {
              setMenuEtiquetas(null);
              ejecutar(() => asignarEtiqueta(id, etiqueta.id));
            }}
          >
            <TagChip nombre={etiqueta.nombre} color={etiqueta.color} />
          </MenuItem>
        ))}
      </Menu>

      <Menu anchorEl={menuAcciones} open={Boolean(menuAcciones)} onClose={() => setMenuAcciones(null)}>
        <MenuItem
          onClick={() => {
            setMenuAcciones(null);
            navigate("/mis-tickets");
          }}
        >
          Ir al listado
        </MenuItem>
        {gestiona && (
          <MenuItem
            onClick={() => {
              setMenuAcciones(null);
              setDialogoEditar(true);
            }}
          >
            Editar ticket
          </MenuItem>
        )}
        {gestiona && (
          <MenuItem
            sx={(theme) => ({ color: theme.palette.priority.urgente.main })}
            onClick={() => {
              setMenuAcciones(null);
              setConfirmarBorrado(true);
            }}
          >
            Eliminar ticket
          </MenuItem>
        )}
      </Menu>

      <ConfirmDialog
        abierto={confirmarSalida}
        titulo="Removerte del ticket"
        mensaje={`Al removerte de ${ticket.folio} quedará sin responsable. Solo administración o supervisión podrá reasignarlo y el cliente no recibe aviso.`}
        textoConfirmar="Removerme"
        peligro
        guardando={ocupado}
        onCerrar={() => setConfirmarSalida(false)}
        onConfirmar={async () => {
          setConfirmarSalida(false);
          await ejecutar(() => liberarTicket(id), "Te removiste del ticket. Solo administración puede reasignarlo.");
        }}
      />

      <ConfirmDialog
        abierto={confirmarBorrado}
        titulo="Eliminar ticket"
        mensaje={`Se eliminará ${ticket.folio} y su historial. Esta acción no se puede deshacer.`}
        textoConfirmar="Eliminar"
        peligro
        guardando={ocupado}
        onCerrar={() => setConfirmarBorrado(false)}
        onConfirmar={async () => {
          await ejecutar(() => eliminarTicket(id));
          setConfirmarBorrado(false);
          navigate("/mis-tickets");
        }}
      />
    </Box>
  );
}
