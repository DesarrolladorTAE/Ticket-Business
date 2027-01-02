/**
 * Adaptadores de la API real → contrato de UI.
 * La API devuelve relaciones anidadas de Eloquent; aquí se normalizan una sola
 * vez para que las pantallas no conozcan variantes (`status` vs `status_id`).
 */

export const ROLES = {
  admin: "Administrador",
  supervisor: "Supervisor",
  agent: "Agente",
  client: "Cliente",
};

export const normalizarRol = (rol) => {
  const valor = String(rol ?? "").trim().toLowerCase();

  if (["administrador", "admin"].includes(valor)) return "admin";
  if (["supervisor"].includes(valor)) return "supervisor";
  if (["agente", "agent"].includes(valor)) return "agent";
  if (["cliente", "client"].includes(valor)) return "client";

  return valor;
};

export const rolVisible = (usuario) =>
  ROLES[normalizarRol(usuario?.company_role || usuario?.role)] ?? "Sin rol";

export const iniciales = (nombre, apellido) => {
  const partes = [nombre, apellido].filter(Boolean);

  if (partes.length === 0) return "?";

  return partes
    .map((parte) => String(parte).trim().charAt(0).toUpperCase())
    .join("")
    .slice(0, 2);
};

export const nombreCompleto = (persona) => {
  if (!persona) return null;

  if (persona.nombre_completo) return persona.nombre_completo;

  const nombre = [persona.name, persona.apellido_paterno, persona.apellido_materno]
    .filter(Boolean)
    .join(" ")
    .trim();

  return nombre || persona.email || null;
};

export const persona = (usuario) => {
  if (!usuario) return null;

  return {
    id: usuario.id,
    nombre: nombreCompleto(usuario),
    iniciales: iniciales(usuario.name ?? usuario.nombre, usuario.apellido_paterno),
    email: usuario.email ?? null,
    rol: usuario.company_role ? rolVisible(usuario) : null,
    avatar: usuario.avatar_url ?? null,
  };
};

/** Estado de vencimiento en token de color del tema. */
const tokenVencimiento = (estado) => {
  switch (estado) {
    case "overdue":
      return "urgente";
    case "due_today":
    case "warning":
      return "alta";
    case "finalized":
      return "baja";
    default:
      return "media";
  }
};

export const normalizarTicket = (crudo) => {
  if (!crudo) return null;

  const estado = crudo.status ?? null;
  const prioridad = crudo.priority ?? null;

  const asignados = (Array.isArray(crudo.assignees) ? crudo.assignees : [])
    .map((asignado) => ({
      ...persona({
        id: asignado.id,
        name: asignado.name ?? asignado.nombre,
        email: asignado.email,
      }),
      principal: Boolean(asignado.principal),
    }))
    .filter(Boolean);

  const principal = asignados.find((asignado) => asignado.principal) ?? asignados[0] ?? null;

  return {
    id: crudo.id,
    folio: crudo.folio,
    titulo: crudo.titulo,
    descripcion: crudo.descripcion,

    estadoId: estado?.id ?? crudo.status_id ?? null,
    estado: estado?.nombre ?? crudo.status_nombre ?? "Sin estado",
    estadoColor: estado?.color ?? null,
    posicion: Number(crudo.position ?? 0),

    prioridadId: prioridad?.id ?? crudo.priority_id ?? null,
    prioridad: prioridad?.nombre ?? crudo.priority_nombre ?? "Sin prioridad",
    prioridadColor: prioridad?.color ?? null,

    sistemaId: crudo.system?.id ?? crudo.system_id ?? null,
    sistema: crudo.system?.nombre ?? crudo.system_nombre ?? null,
    sistemaLogo: crudo.system?.logo_url ?? crudo.system_logo ?? null,

    categoriaId: crudo.category?.id ?? crudo.category_id ?? null,
    categoria: crudo.category?.nombre ?? crudo.seccion_nombre ?? null,

    grupoId: crudo.supportGroup?.id ?? crudo.support_group_id ?? null,
    grupo: crudo.supportGroup?.nombre ?? null,

    clienteId: crudo.client?.id ?? crudo.client_id ?? null,
    cliente: crudo.cliente_nombre ?? nombreCompleto(crudo.client) ?? null,

    creador: persona(crudo.user),

    responsableId:
      crudo.responsable?.id ?? crudo.responsable_id ?? principal?.id ?? null,
    oculto: Boolean(crudo.muted),
    responsable: persona(crudo.responsable) ?? principal,
    asignados,

    etiquetas: Array.isArray(crudo.tags) ? crudo.tags : [],
    adjuntos: Array.isArray(crudo.attachments) ? crudo.attachments : [],
    historial: Array.isArray(crudo.histories) ? crudo.histories : [],
    mensajes: Array.isArray(crudo.comments) ? crudo.comments : [],

    createdAt: crudo.created_at,
    updatedAt: crudo.updated_at,
    resolvedAt: crudo.resolved_at,
    resueltoPor: crudo.resolved_by,

    vence: crudo.due_at ?? null,
    venceLocal: crudo.due_at_local ?? null,
    venceEtiqueta: crudo.due_label ?? null,
    venceEstado: crudo.due_status ?? "unknown",
    diasRestantes: typeof crudo.days_remaining === "number" ? crudo.days_remaining : null,
    tokenVencimiento: tokenVencimiento(crudo.due_status),

    origen: crudo.source ?? "internal",
    tracking: crudo.public_tracking_code ?? null,
    folioPrefijo: crudo.folio_prefijo ?? null,
    folioNumero: crudo.folio_numero ?? null,
  };
};

export const normalizarMensaje = (crudo) => ({
  id: crudo.id,
  mensaje: crudo.message ?? crudo.mensaje ?? "",
  visibilidad: crudo.visibility ?? "public",
  autor: crudo.author_name ?? nombreCompleto(crudo.user) ?? "Sistema",
  autorTipo: crudo.author_type ?? (crudo.user_id ? "user" : "system"),
  esInterno: crudo.visibility === "private",
  adjuntos: Array.isArray(crudo.attachments) ? crudo.attachments : [],
  createdAt: crudo.created_at,
  esSistema: String(crudo.type ?? "").toLowerCase() === "system",
});

export const normalizarCliente = (crudo) => ({
  id: crudo.id,
  nombre: nombreCompleto(crudo),
  iniciales: iniciales(crudo.name ?? crudo.nombre, crudo.apellido_paterno),
  email: crudo.email ?? null,
  telefono: crudo.telefono ?? null,
  activo: Number(crudo.company_status ?? crudo.status ?? 1) === 1,
  tickets: crudo.total_tickets ?? crudo.tickets_count ?? null,
  abiertos: crudo.open_tickets ?? crudo.total_open_tickets ?? null,
  origen: crudo.origin ?? null,
  rol: normalizarRol(crudo.company_role),
});

export const normalizarAgente = (crudo) => ({
  id: crudo.id,
  nombre: nombreCompleto(crudo),
  iniciales: iniciales(crudo.name ?? crudo.nombre, crudo.apellido_paterno),
  email: crudo.email ?? null,
  telefono: crudo.telefono ?? null,
  activo: Number(crudo.status ?? 1) === 1,
  rol: normalizarRol(crudo.company_role ?? crudo.role),
  grupos: Array.isArray(crudo.support_groups) ? crudo.support_groups : [],
  tickets: crudo.tickets_count ?? null,
});
