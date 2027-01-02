import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Radio,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  actualizarTicket,
  asignarEtiqueta,
  asignarResponsables,
  cambiarEstadoTicket,
  listarClientes,
  listarGruposSoporte,
  listarPrioridades,
  listarSecciones,
  listarSistemas,
  quitarEtiqueta,
} from "../services/api";
import { ROLES, normalizarRol } from "../services/adapters";
import { mensajeError } from "../hooks/useAsyncData";
import { Aviso, SelectBuscable } from "../ui/kit";
import DescripcionConVista from "./DescripcionConVista";

/**
 * Fecha local (America/Mexico_City) en formato YYYY-MM-DD para el input date.
 * `due_at_local` ya viene en la zona del panel; si no, se formatea `due_at`.
 */
const fechaLocalISO = (ticket) => {
  const local = String(ticket?.venceLocal ?? "").trim();

  if (/^\d{4}-\d{2}-\d{2}/.test(local)) return local.slice(0, 10);
  if (!ticket?.vence) return "";

  const fecha = new Date(ticket.vence);

  if (Number.isNaN(fecha.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(fecha);
};

const idsAsignados = (ticket) =>
  (ticket?.asignados ?? []).map((asignado) => Number(asignado.id)).filter(Boolean);

const principalAsignado = (ticket) => {
  const asignados = ticket?.asignados ?? [];
  const elegido =
    asignados.find((asignado) => asignado.principal)?.id ??
    asignados[0]?.id ??
    ticket?.responsableId ??
    null;

  return elegido ? Number(elegido) : null;
};

const idsEtiquetas = (etiquetas) =>
  (etiquetas ?? []).map((etiqueta) => Number(etiqueta.id)).filter(Boolean);

const estadoInicial = (ticket) => ({
  titulo: ticket?.titulo ?? "",
  descripcion: ticket?.descripcion ?? "",
  system_id: ticket?.sistemaId ? String(ticket.sistemaId) : "",
  category_id: ticket?.categoriaId ? String(ticket.categoriaId) : "",
  priority_id: ticket?.prioridadId ? String(ticket.prioridadId) : "",
  status_id: ticket?.estadoId ? String(ticket.estadoId) : "",
  support_group_id: ticket?.grupoId ? String(ticket.grupoId) : "",
  client_id: ticket?.clienteId ? String(ticket.clienteId) : "",
  due_date: fechaLocalISO(ticket),
});

const mismosIds = (a = [], b = []) => {
  if (a.length !== b.length) return false;

  const ordenadosA = [...a].map(Number).sort((x, y) => x - y);
  const ordenadosB = [...b].map(Number).sort((x, y) => x - y);

  return ordenadosA.every((valor, indice) => valor === ordenadosB[indice]);
};

const asegurarOpcion = (lista, actual) => {
  if (!actual?.id) return lista;
  if (lista.some((opcion) => String(opcion.id) === String(actual.id))) return lista;

  return [...lista, actual];
};

/**
 * Edición de todos los datos del ticket. Solo se abre para administración y
 * supervisión (misma regla que `PATCH /tickets/{id}`).
 *
 * Los campos escalares se envían juntos en un solo PATCH; el estado, las
 * etiquetas y los responsables usan sus endpoints propios para conservar sus
 * avisos, bitácora y reglas de posición. Solo se envía lo que cambió.
 */
export default function EditarTicketDialog({
  abierto,
  ticket,
  estados = [],
  agentes = [],
  catalogoEtiquetas = [],
  etiquetasTicket = [],
  onCerrar,
  onGuardado,
  onRecargar,
}) {
  /*
   * El componente se monta cada vez que se abre el diálogo (el padre lo
   * condiciona con `{dialogoEditar && ...}`), así que el estado inicial se
   * toma una sola vez del ticket vigente.
   */
  const [formulario, setFormulario] = useState(() => estadoInicial(ticket));
  const [original] = useState(() => estadoInicial(ticket));
  const [responsables, setResponsables] = useState(() => ({
    ids: idsAsignados(ticket),
    principal: principalAsignado(ticket),
  }));
  const [responsablesOriginal] = useState(() => ({
    ids: idsAsignados(ticket),
    principal: principalAsignado(ticket),
  }));
  const [etiquetas, setEtiquetas] = useState(() => idsEtiquetas(etiquetasTicket));
  const [etiquetasOriginal] = useState(() => idsEtiquetas(etiquetasTicket));
  const [catalogos, setCatalogos] = useState(() => ({
    // Se arranca con la opción actual del ticket para que los selects muestren
    // su valor desde el primer render, antes de que lleguen los catálogos.
    sistemas: asegurarOpcion([], { id: ticket?.sistemaId, nombre: ticket?.sistema }),
    secciones: asegurarOpcion([], {
      id: ticket?.categoriaId,
      nombre: ticket?.categoria,
      system_id: ticket?.sistemaId,
      estado: 1,
    }),
    prioridades: asegurarOpcion([], { id: ticket?.prioridadId, nombre: ticket?.prioridad }),
    grupos: asegurarOpcion([], { id: ticket?.grupoId, nombre: ticket?.grupo }),
    clientes: asegurarOpcion([], { id: ticket?.clienteId, nombre: ticket?.cliente }),
  }));
  const [busqueda, setBusqueda] = useState("");
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!abierto || !ticket) return undefined;

    let vigente = true;

    const cargar = async () => {
      const [sistemas, secciones, prioridades, grupos, clientes] = await Promise.allSettled([
        listarSistemas(),
        listarSecciones(),
        listarPrioridades(),
        listarGruposSoporte(),
        listarClientes(),
      ]);

      if (!vigente) return;

      const valor = (resultado) => (resultado.status === "fulfilled" ? resultado.value : []);
      const filasClientes = valor(clientes)?.filas ?? [];

      setCatalogos({
        sistemas: asegurarOpcion(valor(sistemas), {
          id: ticket.sistemaId,
          nombre: ticket.sistema,
        }),
        secciones: asegurarOpcion(valor(secciones), {
          id: ticket.categoriaId,
          nombre: ticket.categoria,
          system_id: ticket.sistemaId,
          estado: 1,
        }),
        prioridades: asegurarOpcion(valor(prioridades), {
          id: ticket.prioridadId,
          nombre: ticket.prioridad,
        }),
        grupos: asegurarOpcion(valor(grupos), {
          id: ticket.grupoId,
          nombre: ticket.grupo,
        }),
        clientes: asegurarOpcion(filasClientes, {
          id: ticket.clienteId,
          nombre: ticket.cliente,
        }),
      });

      setCargando(false);
    };

    cargar();

    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto]);

  const seccionesDeSistema = (systemId) =>
    catalogos.secciones.filter(
      (seccion) =>
        String(seccion.system_id) === String(systemId) &&
        (Number(seccion.estado ?? 1) === 1 || String(seccion.id) === String(original?.category_id)),
    );

  const seccionesDisponibles = useMemo(
    () => (formulario?.system_id ? seccionesDeSistema(formulario.system_id) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogos.secciones, formulario?.system_id, original?.category_id],
  );

  const opcionesResponsables = useMemo(() => {
    const base = Array.isArray(agentes) ? agentes : [];
    const faltantes = (ticket?.asignados ?? [])
      .filter((asignado) => !base.some((usuario) => Number(usuario.id) === Number(asignado.id)))
      .map((asignado) => ({
        id: asignado.id,
        name: asignado.nombre,
        email: asignado.email,
        company_role: "agent",
      }));

    return [...base, ...faltantes];
  }, [agentes, ticket]);

  const responsablesFiltrados = opcionesResponsables.filter((usuario) => {
    const texto = `${usuario.name ?? usuario.nombre ?? ""} ${usuario.email ?? ""}`
      .toLowerCase()
      .trim();

    return texto.includes(busqueda.trim().toLowerCase());
  });

  const actualizar = (campo) => (evento) =>
    setFormulario((previo) => ({ ...previo, [campo]: evento.target.value }));

  const cambiarSistema = (valor) => {
    setFormulario((previo) => {
      const secciones = seccionesDeSistema(valor);
      const conserva = secciones.some((seccion) => String(seccion.id) === String(previo.category_id));

      return {
        ...previo,
        system_id: valor,
        category_id: conserva ? previo.category_id : String(secciones[0]?.id ?? ""),
      };
    });
  };

  const alternarResponsable = (id) => {
    setResponsables((actual) => {
      const existe = actual.ids.includes(id);

      if (existe) {
        const siguiente = actual.ids.filter((item) => item !== id);

        return {
          ids: siguiente,
          principal: Number(actual.principal) === id ? siguiente[0] ?? null : actual.principal,
        };
      }

      return {
        ids: [...actual.ids, id],
        principal: actual.principal ?? id,
      };
    });
  };

  const alternarEtiqueta = (id) => {
    setEtiquetas((actual) =>
      actual.includes(id) ? actual.filter((item) => item !== id) : [...actual, id],
    );
  };

  const cerrar = () => {
    if (guardando) return;
    onCerrar?.();
  };

  const guardar = async () => {
    setError(null);

    const titulo = formulario.titulo.trim();

    if (!titulo) return setError("El título es obligatorio.");
    if (!formulario.descripcion.trim()) return setError("La descripción es obligatoria.");
    if (!formulario.system_id) return setError("Selecciona una categoría.");
    if (!formulario.category_id) return setError("Selecciona una sección.");
    if (!formulario.priority_id) return setError("Selecciona una prioridad.");
    if (!formulario.status_id) return setError("Selecciona un estado.");
    if (formulario.due_date && !/^\d{4}-\d{2}-\d{2}$/.test(formulario.due_date)) {
      return setError("La fecha final de entrega no es válida.");
    }
    if (responsablesOriginal.ids.length > 0 && responsables.ids.length === 0) {
      return setError("Debe quedar al menos un responsable en el ticket.");
    }

    setGuardando(true);

    let cambios = 0;

    try {
      const payload = {};

      if (titulo !== original.titulo) payload.titulo = titulo;
      if (formulario.descripcion !== original.descripcion) {
        payload.descripcion = formulario.descripcion;
      }
      if (formulario.system_id !== original.system_id) {
        payload.system_id = Number(formulario.system_id);
      }
      if (formulario.category_id !== original.category_id) {
        payload.category_id = Number(formulario.category_id);
      }
      if (formulario.priority_id !== original.priority_id) {
        payload.priority_id = Number(formulario.priority_id);
      }
      if (formulario.support_group_id !== original.support_group_id) {
        payload.support_group_id = formulario.support_group_id
          ? Number(formulario.support_group_id)
          : null;
      }
      if (formulario.client_id !== original.client_id) {
        payload.client_id = formulario.client_id ? Number(formulario.client_id) : null;
      }
      if (formulario.due_date !== original.due_date) {
        payload.due_date = formulario.due_date || null;
      }

      if (Object.keys(payload).length > 0) {
        await actualizarTicket(ticket.id, payload);
        cambios += Object.keys(payload).length;
      }

      if (formulario.status_id !== original.status_id) {
        await cambiarEstadoTicket(ticket.id, Number(formulario.status_id));
        cambios += 1;
      }

      const agregadas = etiquetas.filter((id) => !etiquetasOriginal.includes(id));
      const quitadas = etiquetasOriginal.filter((id) => !etiquetas.includes(id));

      for (const etiquetaId of agregadas) {
        await asignarEtiqueta(ticket.id, etiquetaId);
        cambios += 1;
      }

      for (const etiquetaId of quitadas) {
        await quitarEtiqueta(ticket.id, etiquetaId);
        cambios += 1;
      }

      const responsablesCambiaron =
        !mismosIds(responsables.ids, responsablesOriginal.ids) ||
        Number(responsables.principal ?? 0) !== Number(responsablesOriginal.principal ?? 0);

      if (responsablesCambiaron && responsables.ids.length > 0) {
        await asignarResponsables(ticket.id, responsables.ids, responsables.principal);
        cambios += 1;
      }

      if (cambios === 0) {
        onCerrar?.();
        return;
      }

      onGuardado?.("Ticket actualizado correctamente.");
    } catch (fallo) {
      setError(mensajeError(fallo, "No se pudo actualizar el ticket."));
      onRecargar?.();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog open={abierto} onClose={cerrar} fullWidth maxWidth="md">
      <DialogTitle sx={{ pb: 1 }}>
        Editar ticket
        {ticket?.folio && (
          <Typography
            component="span"
            variant="caption"
            sx={(theme) => ({ ...theme.typography.mono, ml: 1, color: "text.secondary" })}
          >
            {ticket.folio}
          </Typography>
        )}
      </DialogTitle>

      <Divider />

      <DialogContent>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
            <TextField
              label="Título"
              size="small"
              fullWidth
              value={formulario.titulo}
              onChange={actualizar("titulo")}
              slotProps={{ htmlInput: { maxLength: 200 } }}
              disabled={guardando}
            />

            <DescripcionConVista
              valor={formulario.descripcion}
              onChange={(valor) => setFormulario((previo) => ({ ...previo, descripcion: valor }))}
              minRows={5}
              limite={4000}
              ayuda="Lo que se cambie aquí es lo que verá quien consulte el ticket."
            />

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 1.75,
              }}
            >
              <SelectBuscable
                etiqueta="Categoría"
                opciones={catalogos.sistemas}
                valor={formulario.system_id}
                onChange={cambiarSistema}
                placeholder="Buscar categoría…"
                disabled={guardando || cargando}
              />

              <SelectBuscable
                etiqueta="Sección"
                opciones={seccionesDisponibles}
                valor={formulario.category_id}
                onChange={(valor) => setFormulario((previo) => ({ ...previo, category_id: valor }))}
                disabled={guardando || cargando || seccionesDisponibles.length === 0}
                helperText={
                  seccionesDisponibles.length === 0 ? "Esta categoría no tiene secciones" : undefined
                }
                placeholder="Buscar sección…"
              />

              <TextField
                select
                label="Prioridad"
                size="small"
                value={formulario.priority_id}
                onChange={actualizar("priority_id")}
                disabled={guardando || cargando}
              >
                {catalogos.prioridades.map((prioridad) => (
                  <MenuItem key={prioridad.id} value={String(prioridad.id)}>
                    {prioridad.nombre}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Estado"
                size="small"
                value={formulario.status_id}
                onChange={actualizar("status_id")}
                disabled={guardando || cargando}
              >
                {estados.map((estado) => (
                  <MenuItem key={estado.id} value={String(estado.id)}>
                    {estado.nombre}
                  </MenuItem>
                ))}
              </TextField>

              <TextField
                select
                label="Grupo de soporte"
                size="small"
                value={formulario.support_group_id}
                onChange={actualizar("support_group_id")}
                disabled={guardando || cargando}
              >
                <MenuItem value="">Sin grupo</MenuItem>
                {catalogos.grupos.map((grupo) => (
                  <MenuItem key={grupo.id} value={String(grupo.id)}>
                    {grupo.nombre}
                  </MenuItem>
                ))}
              </TextField>

              <SelectBuscable
                etiqueta="Cliente"
                opciones={catalogos.clientes}
                valor={formulario.client_id}
                onChange={(valor) => setFormulario((previo) => ({ ...previo, client_id: valor }))}
                permitirVacio
                textoVacio="Sin cliente asociado"
                placeholder="Buscar cliente…"
                disabled={guardando || cargando}
              />

              <TextField
                label="Fecha final de entrega"
                type="date"
                size="small"
                value={formulario.due_date}
                onChange={actualizar("due_date")}
                slotProps={{ inputLabel: { shrink: true } }}
                helperText="Día en que se entrega el ticket. Déjala vacía para quitarla."
                disabled={guardando}
              />
            </Box>

            <Box>
              <Typography variant="overline" sx={{ color: "text.disabled" }}>
                Etiquetas
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
                {catalogoEtiquetas.length === 0 && (
                  <Typography variant="caption" sx={{ color: "text.disabled" }}>
                    No hay etiquetas disponibles.
                  </Typography>
                )}
                {catalogoEtiquetas.map((etiqueta) => {
                  const activa = etiquetas.includes(Number(etiqueta.id));

                  return (
                    <Chip
                      key={etiqueta.id}
                      label={etiqueta.nombre}
                      size="small"
                      onClick={() => !guardando && alternarEtiqueta(Number(etiqueta.id))}
                      variant={activa ? "filled" : "outlined"}
                      sx={
                        activa
                          ? (theme) => ({
                              backgroundColor: theme.palette.action.selected,
                              color: theme.palette.primary.main,
                            })
                          : undefined
                      }
                    />
                  );
                })}
              </Box>
            </Box>

            <Box>
              <Typography variant="overline" sx={{ color: "text.disabled" }}>
                Responsables
              </Typography>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 0.75 }}>
                El principal aparece en el tablero y recibe los avisos por correo.
              </Typography>

              <TextField
                size="small"
                fullWidth
                placeholder="Buscar por nombre o correo"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                disabled={guardando}
                sx={{ mb: 0.75 }}
              />

              <List dense disablePadding sx={{ maxHeight: 200, overflowY: "auto" }}>
                {responsablesFiltrados.length === 0 && (
                  <Typography variant="body2" sx={{ p: 1.5, color: "text.secondary" }}>
                    Sin usuarios disponibles.
                  </Typography>
                )}

                {responsablesFiltrados.map((usuario) => {
                  const id = Number(usuario.id);
                  const marcado = responsables.ids.includes(id);

                  return (
                    <ListItemButton
                      key={id}
                      onClick={() => !guardando && alternarResponsable(id)}
                      sx={{ borderRadius: 1, py: 0.25 }}
                    >
                      <Checkbox edge="start" checked={marcado} tabIndex={-1} disableRipple />

                      <ListItemText
                        primary={usuario.name ?? usuario.nombre ?? "Usuario"}
                        secondary={
                          ROLES[normalizarRol(usuario.company_role ?? usuario.role)] ?? "Sin rol"
                        }
                        slotProps={{ primary: { fontSize: "0.8125rem" }, secondary: { fontSize: "0.6875rem" } }}
                      />

                      {marcado && (
                        <Tooltip title="Responsable principal">
                          <Radio
                            checked={Number(responsables.principal) === id}
                            onClick={(evento) => {
                              evento.stopPropagation();
                              setResponsables((actual) => ({ ...actual, principal: id }));
                            }}
                            size="small"
                          />
                        </Tooltip>
                      )}
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>

            {error && <Aviso>{error}</Aviso>}
        </Box>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={cerrar} disabled={guardando}>
          Cancelar
        </Button>
        {cargando && (
          <Typography variant="caption" sx={{ color: "text.secondary", mr: "auto" }}>
            Cargando catálogos…
          </Typography>
        )}
        <Button variant="contained" onClick={guardar} disabled={guardando || cargando}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
