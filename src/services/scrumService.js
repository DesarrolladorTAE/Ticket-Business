/**
 * panel-ticket · Capa de datos centralizada (API-First / Agent-Ready)
 * ---------------------------------------------------------------------------
 * Este módulo es la única fuente de verdad del área operativa. La UI no
 * conoce el origen de los datos: consume el store y las funciones puras de
 * este servicio. Cuando exista el endpoint real, solo se sustituye la carga
 * inicial del store; los contratos de salida hacia agentes no cambian.
 *
 * Nomenclatura: los campos de ticket respetan el modelo de negocio existente
 * (`folio`, `titulo`, `descripcion`, `prioridad`, `estado`, `responsable_id`,
 * `system_id`, `category_id`). Los campos Scrum (`sprint_id`, `story_points`,
 * `historial`) son la extensión de Fase 1 acordada para el tablero.
 *
 * @typedef {"todo"|"in_progress"|"code_review"|"done"} EstadoTablero
 * @typedef {"urgente"|"alta"|"media"|"baja"} PrioridadTicket
 */

export const ESQUEMA_VERSION = "1.0.0";

/* --------------------------------------------------------------------------
 * Catálogos
 * ----------------------------------------------------------------------- */

/** Columnas del tablero en el orden del flujo Scrum. */
export const COLUMNAS = [
  {
    id: "todo",
    nombre: "To Do",
    descripcion: "Comprometido en el sprint, sin iniciar",
    token: "todo",
  },
  {
    id: "in_progress",
    nombre: "In Progress",
    descripcion: "En desarrollo activo",
    token: "in_progress",
  },
  {
    id: "code_review",
    nombre: "Code Review",
    descripcion: "Esperando revisión de pares",
    token: "code_review",
  },
  {
    id: "done",
    nombre: "Done",
    descripcion: "Aceptado y cerrado en el sprint",
    token: "done",
  },
];

export const ORDEN_COLUMNAS = COLUMNAS.map((columna) => columna.id);

/** Prioridades alineadas a `ticket_priorities` (id = catálogo del backend). */
export const PRIORIDADES = {
  urgente: { id: 1, nombre: "Urgente", rango: 0 },
  alta: { id: 2, nombre: "Alta", rango: 1 },
  media: { id: 3, nombre: "Media", rango: 2 },
  baja: { id: 4, nombre: "Baja", rango: 3 },
};

/** Estados del backend (`ticket_statuses`) ↔ columna del tablero. */
export const ESTADO_A_STATUS_ID = {
  todo: 1,
  in_progress: 2,
  code_review: 3,
  done: 4,
};

/* --------------------------------------------------------------------------
 * Utilidades de fecha (los mocks se mantienen relativos a "hoy")
 * ----------------------------------------------------------------------- */

const DIA_MS = 24 * 60 * 60 * 1000;

const inicioDelDia = (fecha) => {
  const copia = new Date(fecha);
  copia.setHours(0, 0, 0, 0);

  return copia;
};

const sumarDias = (fecha, dias) => new Date(fecha.getTime() + dias * DIA_MS);

const aISO = (fecha) => new Date(fecha).toISOString();

/**
 * Días naturales restantes del sprint (0 si ya cerró).
 * @param {{ fin: string }} sprint
 * @param {Date} [ahora]
 */
export function diasRestantesSprint(sprint, ahora = new Date()) {
  if (!sprint?.fin) return 0;

  const diferencia = new Date(sprint.fin).getTime() - ahora.getTime();

  return Math.max(0, Math.ceil(diferencia / DIA_MS));
}

/* --------------------------------------------------------------------------
 * Datos mock realistas (equipo de ingeniería + Sprint 14)
 * ----------------------------------------------------------------------- */

/** `color` referencia un token pastel del tema (`palette.soft`). */
export const EQUIPO = [
  { id: 11, nombre: "Ana", apellido: "Ruiz", rol: "Frontend Lead", color: "violet", email: "ana.ruiz@thebusinessticket.com" },
  { id: 12, nombre: "Diego", apellido: "Salas", rol: "Backend", color: "teal", email: "diego.salas@thebusinessticket.com" },
  { id: 13, nombre: "Mariana", apellido: "Ortiz", rol: "Fullstack", color: "amber", email: "mariana.ortiz@thebusinessticket.com" },
  { id: 14, nombre: "Luis", apellido: "Pineda", rol: "Backend", color: "sky", email: "luis.pineda@thebusinessticket.com" },
  { id: 15, nombre: "Sofía", apellido: "Herrera", rol: "QA Engineer", color: "rose", email: "sofia.herrera@thebusinessticket.com" },
  { id: 16, nombre: "Emilio", apellido: "Cárdenas", rol: "DevOps", color: "lime", email: "emilio.cardenas@thebusinessticket.com" },
  { id: 17, nombre: "Valentina", apellido: "Ríos", rol: "Product Designer", color: "indigo", email: "valentina.rios@thebusinessticket.com" },
];

const equipoPorId = new Map(EQUIPO.map((persona) => [persona.id, persona]));

const HOY = inicioDelDia(new Date());
const INICIO_SPRINT_14 = sumarDias(HOY, -6);
const FIN_SPRINT_14 = sumarDias(INICIO_SPRINT_14, 17);

export const SPRINTS = [
  {
    id: 14,
    nombre: "Sprint 14",
    estado: "activo",
    inicio: aISO(INICIO_SPRINT_14),
    fin: aISO(FIN_SPRINT_14),
    objetivo: "Exponer el contrato de agentes y estabilizar las métricas del tablero.",
  },
  {
    id: 13,
    nombre: "Sprint 13",
    estado: "cerrado",
    inicio: aISO(sumarDias(INICIO_SPRINT_14, -18)),
    fin: aISO(sumarDias(INICIO_SPRINT_14, -1)),
    objetivo: "Cerrar la deuda de accesos públicos y adjuntos firmados.",
  },
  {
    id: 15,
    nombre: "Sprint 15",
    estado: "planificado",
    inicio: aISO(sumarDias(FIN_SPRINT_14, 1)),
    fin: aISO(sumarDias(FIN_SPRINT_14, 18)),
    objetivo: "Habilitar backlog priorizado y automatizaciones de webhook.",
  },
];

export const obtenerSprintActivo = (sprints = SPRINTS) =>
  sprints.find((sprint) => sprint.estado === "activo") ?? sprints[0];

/** Constructor interno para mantener los mocks consistentes y legibles. */
const construirTicket = ({
  id,
  folio,
  titulo,
  descripcion,
  estado,
  prioridad,
  responsable_id,
  story_points,
  etiqueta,
  categoria,
  sistema,
  creadoDias,
  venceDias,
}) => {
  const responsable = equipoPorId.get(responsable_id) ?? null;

  return {
    id,
    folio,
    titulo,
    descripcion,
    company_id: 1,
    system_id: sistema.id,
    sistema,
    category_id: categoria.id,
    categoria,
    etiqueta: { ...etiqueta, id: etiqueta.id ?? id },
    prioridad: { clave: prioridad, ...PRIORIDADES[prioridad] },
    estado,
    status_id: ESTADO_A_STATUS_ID[estado],
    responsable_id: responsable?.id ?? null,
    responsable: responsable
      ? {
          id: responsable.id,
          nombre: responsable.nombre,
          apellido: responsable.apellido,
          nombre_completo: `${responsable.nombre} ${responsable.apellido}`,
          iniciales: `${responsable.nombre.charAt(0)}${responsable.apellido.charAt(0)}`,
          rol: responsable.rol,
          color: responsable.color,
          email: responsable.email,
        }
      : null,
    story_points,
    sprint_id: 14,
    etiquetas: [etiqueta.nombre],
    created_at: aISO(sumarDias(INICIO_SPRINT_14, creadoDias)),
    updated_at: aISO(sumarDias(HOY, -1)),
    due_at: aISO(sumarDias(HOY, venceDias)),
    historial: [],
  };
};

const SISTEMA_CORE = { id: 3, nombre: "Panel operativo" };
const SISTEMA_API = { id: 7, nombre: "API externa" };
const SISTEMA_INFRA = { id: 9, nombre: "Infraestructura" };

export const TICKETS_INICIALES = [
  construirTicket({
    id: 141,
    folio: "SCR-141",
    titulo: "Habilitar expiración configurable de tokens de API externa",
    descripcion:
      "Los tokens de integración no expiran. Se requiere TTL configurable por empresa y revocación inmediata desde el panel.",
    estado: "todo",
    prioridad: "alta",
    responsable_id: 11,
    story_points: 3,
    etiqueta: { id: 21, nombre: "Tokens", color: "sky" },
    categoria: { id: 4, nombre: "Seguridad" },
    sistema: SISTEMA_API,
    creadoDias: 1,
    venceDias: 9,
  }),
  construirTicket({
    id: 138,
    folio: "SCR-138",
    titulo: "Validar firma de webhooks en el receptor de eventos",
    descripcion:
      "Verificar `X-TBT-Signature` con HMAC-SHA256 y rechazar payloads sin firma o con desfase mayor a 5 minutos.",
    estado: "todo",
    prioridad: "alta",
    responsable_id: 14,
    story_points: 5,
    etiqueta: { id: 22, nombre: "Webhooks", color: "teal" },
    categoria: { id: 5, nombre: "Integraciones" },
    sistema: SISTEMA_API,
    creadoDias: 2,
    venceDias: 7,
  }),
  construirTicket({
    id: 135,
    folio: "SCR-135",
    titulo: "Migrar adjuntos históricos a Drive con verificación MD5",
    descripcion:
      "Sincronizar el staging heredado, comparar tamaño y MD5, y registrar el resultado por archivo antes de retirar la copia local.",
    estado: "todo",
    prioridad: "media",
    responsable_id: 16,
    story_points: 8,
    etiqueta: { id: 23, nombre: "Infraestructura", color: "lime" },
    categoria: { id: 6, nombre: "Operación" },
    sistema: SISTEMA_INFRA,
    creadoDias: 3,
    venceDias: 12,
  }),
  construirTicket({
    id: 133,
    folio: "SCR-133",
    titulo: "Alertas de vencimiento de SLA por correo",
    descripcion:
      "Notificar al responsable 24 horas antes del vencimiento y escalar al supervisor cuando el ticket ya está vencido.",
    estado: "todo",
    prioridad: "media",
    responsable_id: 13,
    story_points: 3,
    etiqueta: { id: 24, nombre: "SLA", color: "amber" },
    categoria: { id: 7, nombre: "Notificaciones" },
    sistema: SISTEMA_CORE,
    creadoDias: 4,
    venceDias: 11,
  }),
  construirTicket({
    id: 130,
    folio: "SCR-130",
    titulo: "Rediseñar bandeja de tickets compartidos",
    descripcion:
      "Reducir la carga visual de la bandeja: jerarquía tipográfica, un solo acento y métricas de lectura rápida.",
    estado: "todo",
    prioridad: "baja",
    responsable_id: 17,
    story_points: 2,
    etiqueta: { id: 25, nombre: "Design system", color: "indigo" },
    categoria: { id: 8, nombre: "Producto" },
    sistema: SISTEMA_CORE,
    creadoDias: 5,
    venceDias: 16,
  }),

  construirTicket({
    id: 128,
    folio: "SCR-128",
    titulo: "Bloquear transición a Done sin responsable asignado",
    descripcion:
      "La regla de flujo impide cerrar el ticket si `responsable_id` es nulo o si quedan story points sin aceptar.",
    estado: "in_progress",
    prioridad: "alta",
    responsable_id: 11,
    story_points: 3,
    etiqueta: { id: 26, nombre: "Flujo Scrum", color: "violet" },
    categoria: { id: 2, nombre: "Ciclo de vida" },
    sistema: SISTEMA_CORE,
    creadoDias: 1,
    venceDias: 4,
  }),
  construirTicket({
    id: 126,
    folio: "SCR-126",
    titulo: "Panel de métricas por columna en tiempo real",
    descripcion:
      "Exponer conteo y story points por columna, con el mismo contrato que consumen los agentes externos.",
    estado: "in_progress",
    prioridad: "alta",
    responsable_id: 13,
    story_points: 5,
    etiqueta: { id: 27, nombre: "Métricas", color: "sky" },
    categoria: { id: 3, nombre: "Observabilidad" },
    sistema: SISTEMA_CORE,
    creadoDias: 2,
    venceDias: 5,
  }),
  construirTicket({
    id: 124,
    folio: "SCR-124",
    titulo: "Sincronizar etiquetas entre ticket y API externa",
    descripcion:
      "Al asignar una etiqueta en el panel, propagar el evento `ticket.tags_updated` sin duplicar notificaciones.",
    estado: "in_progress",
    prioridad: "media",
    responsable_id: 12,
    story_points: 2,
    etiqueta: { id: 28, nombre: "API externa", color: "sky" },
    categoria: { id: 5, nombre: "Integraciones" },
    sistema: SISTEMA_API,
    creadoDias: 3,
    venceDias: 8,
  }),
  construirTicket({
    id: 121,
    folio: "SCR-121",
    titulo: "Corregir desfase de zona horaria en vencimientos",
    descripcion:
      "`due_at` se guarda en UTC y se mostraba sin convertir a America/Mexico_City, adelantando el vencimiento un día.",
    estado: "in_progress",
    prioridad: "urgente",
    responsable_id: 14,
    story_points: 3,
    etiqueta: { id: 29, nombre: "SLA", color: "amber" },
    categoria: { id: 9, nombre: "Defecto" },
    sistema: SISTEMA_CORE,
    creadoDias: 0,
    venceDias: 1,
  }),

  construirTicket({
    id: 118,
    folio: "SCR-118",
    titulo: "Contrato OpenAPI para consulta de sprints",
    descripcion:
      "Documentar `/sprints/{id}/board` y `/sprints/{id}/metrics` con ejemplos listos para agentes externos.",
    estado: "code_review",
    prioridad: "media",
    responsable_id: 12,
    story_points: 5,
    etiqueta: { id: 30, nombre: "API externa", color: "sky" },
    categoria: { id: 5, nombre: "Integraciones" },
    sistema: SISTEMA_API,
    creadoDias: 1,
    venceDias: 6,
  }),
  construirTicket({
    id: 116,
    folio: "SCR-116",
    titulo: "Optimizar consulta del tablero con índice compuesto",
    descripcion:
      "Añadir índice `(company_id, sprint_id, status_id)` y medir el tablero con 50k tickets antes de liberar.",
    estado: "code_review",
    prioridad: "alta",
    responsable_id: 14,
    story_points: 2,
    etiqueta: { id: 31, nombre: "Rendimiento", color: "rose" },
    categoria: { id: 10, nombre: "Base de datos" },
    sistema: SISTEMA_INFRA,
    creadoDias: 2,
    venceDias: 3,
  }),
  construirTicket({
    id: 114,
    folio: "SCR-114",
    titulo: "Tarjeta de ticket accesible por teclado",
    descripcion:
      "Las tarjetas deben ser focusables, anunciar folio y prioridad, y abrir el detalle con Enter o Espacio.",
    estado: "code_review",
    prioridad: "media",
    responsable_id: 11,
    story_points: 3,
    etiqueta: { id: 32, nombre: "Accesibilidad", color: "violet" },
    categoria: { id: 11, nombre: "Frontend" },
    sistema: SISTEMA_CORE,
    creadoDias: 3,
    venceDias: 10,
  }),

  construirTicket({
    id: 112,
    folio: "SCR-112",
    titulo: "Autenticación por token para agentes externos",
    descripcion:
      "Middleware dedicado con scopes por empresa, registro de consultas y límite de tasa por token.",
    estado: "done",
    prioridad: "alta",
    responsable_id: 12,
    story_points: 5,
    etiqueta: { id: 33, nombre: "API externa", color: "sky" },
    categoria: { id: 4, nombre: "Seguridad" },
    sistema: SISTEMA_API,
    creadoDias: 1,
    venceDias: -2,
  }),
  construirTicket({
    id: 109,
    folio: "SCR-109",
    titulo: "Migrar estilos heredados a tokens del tema",
    descripcion:
      "Sustituir colores literales por tokens semánticos y eliminar sombras residuales en los contenedores operativos.",
    estado: "done",
    prioridad: "media",
    responsable_id: 11,
    story_points: 3,
    etiqueta: { id: 34, nombre: "Design system", color: "indigo" },
    categoria: { id: 11, nombre: "Frontend" },
    sistema: SISTEMA_CORE,
    creadoDias: 0,
    venceDias: -3,
  }),
  construirTicket({
    id: 106,
    folio: "SCR-106",
    titulo: "Webhook de cambio de estado con reintentos",
    descripcion:
      "Entrega idempotente con `event_id`, reintentos exponenciales y registro de la última respuesta por suscriptor.",
    estado: "done",
    prioridad: "alta",
    responsable_id: 13,
    story_points: 5,
    etiqueta: { id: 35, nombre: "Webhooks", color: "teal" },
    categoria: { id: 5, nombre: "Integraciones" },
    sistema: SISTEMA_API,
    creadoDias: 0,
    venceDias: -4,
  }),
  construirTicket({
    id: 103,
    folio: "SCR-103",
    titulo: "Persistir filtro por responsable en la URL",
    descripcion:
      "El filtro activo del tablero debe sobrevivir a recargas y poder compartirse entre supervisores.",
    estado: "done",
    prioridad: "baja",
    responsable_id: 17,
    story_points: 1,
    etiqueta: { id: 36, nombre: "Tablero", color: "slate" },
    categoria: { id: 11, nombre: "Frontend" },
    sistema: SISTEMA_CORE,
    creadoDias: 0,
    venceDias: -5,
  }),
];

/* --------------------------------------------------------------------------
 * Funciones puras de consulta y métricas
 * ----------------------------------------------------------------------- */

const normalizarTexto = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** Texto indexable de un ticket para la búsqueda rápida. */
const campoBusqueda = (ticket) =>
  normalizarTexto(
    [
      ticket.folio,
      ticket.titulo,
      ticket.descripcion,
      ticket.etiqueta?.nombre,
      ticket.categoria?.nombre,
      ticket.sistema?.nombre,
      ticket.responsable?.nombre_completo,
    ]
      .filter(Boolean)
      .join(" "),
  );

/**
 * Filtra por búsqueda libre (folio, título, etiqueta, sistema, responsable)
 * y por responsable. Cada término de búsqueda debe aparecer en el ticket.
 * @param {Array} tickets
 * @param {{ busqueda?: string, responsableId?: number|null }} filtros
 */
export function filtrarTickets(tickets, { busqueda = "", responsableId = null } = {}) {
  const terminos = normalizarTexto(busqueda).split(/\s+/).filter(Boolean);

  return tickets.filter((ticket) => {
    if (responsableId && ticket.responsable_id !== responsableId) return false;
    if (terminos.length === 0) return true;

    const indice = campoBusqueda(ticket);

    return terminos.every((termino) => indice.includes(termino));
  });
}

/** Orden estable dentro de cada columna: prioridad, luego puntos, luego folio. */
export function ordenarTickets(a, b) {
  const rangoA = a.prioridad?.rango ?? 9;
  const rangoB = b.prioridad?.rango ?? 9;

  if (rangoA !== rangoB) return rangoA - rangoB;
  if (b.story_points !== a.story_points) return b.story_points - a.story_points;

  return a.folio.localeCompare(b.folio);
}

/**
 * Agrupa por columna respetando `ORDEN_COLUMNAS`. Siempre devuelve las cuatro
 * claves para que la UI no tenga que comprobar existencia.
 * @param {Array} tickets
 * @returns {Record<EstadoTablero, Array>}
 */
export function agruparPorColumna(tickets) {
  const grupos = Object.fromEntries(ORDEN_COLUMNAS.map((estado) => [estado, []]));

  tickets.forEach((ticket) => {
    const grupo = grupos[ticket.estado];

    if (grupo) grupo.push(ticket);
  });

  ORDEN_COLUMNAS.forEach((estado) => grupos[estado].sort(ordenarTickets));

  return grupos;
}

/** Conteo y suma de story points de un conjunto de tickets. */
export function calcularMetricasColumna(tickets) {
  return {
    total: tickets.length,
    storyPoints: tickets.reduce((suma, ticket) => suma + (ticket.story_points ?? 0), 0),
  };
}

/**
 * Métricas del tablero completo. Es el mismo cálculo que se expone a agentes
 * externos, para que el número de la UI y el de la API nunca diverjan.
 */
export function calcularMetricasTablero(tickets) {
  const porColumna = {};
  let storyPointsTotales = 0;

  COLUMNAS.forEach(({ id }) => {
    const metricas = calcularMetricasColumna(tickets.filter((ticket) => ticket.estado === id));

    porColumna[id] = metricas;
    storyPointsTotales += metricas.storyPoints;
  });

  const completados = porColumna.done;

  return {
    totalTickets: tickets.length,
    storyPointsTotales,
    porColumna,
    completados,
    progreso: storyPointsTotales === 0 ? 0 : completados.storyPoints / storyPointsTotales,
  };
}

/* --------------------------------------------------------------------------
 * Transiciones de estado (mismas reglas que aplicará el backend)
 * ----------------------------------------------------------------------- */

/**
 * Regla Scrum de Fase 1: no se cierra un ticket sin responsable asignado.
 * @returns {{ permitido: boolean, motivo?: string }}
 */
export function validarTransicion(ticket, estadoDestino) {
  if (!ORDEN_COLUMNAS.includes(estadoDestino)) {
    return { permitido: false, motivo: "La columna destino no existe en el tablero." };
  }

  if (ticket.estado === estadoDestino) {
    return { permitido: false, motivo: "El ticket ya se encuentra en esa columna." };
  }

  if (estadoDestino === "done" && !ticket.responsable_id) {
    return { permitido: false, motivo: "Asigna un responsable antes de cerrar el ticket." };
  }

  return { permitido: true };
}

/**
 * Devuelve una nueva colección con el ticket movido. Función pura: no muta la
 * entrada, de modo que el store pueda comparar referencias sin riesgos.
 * @param {Array} tickets
 * @param {{ ticketId: number, estado: EstadoTablero, actor?: { id: number, nombre: string } }} movimiento
 */
export function moverTicket(tickets, { ticketId, estado, actor = null }) {
  const ticket = tickets.find((item) => item.id === ticketId);

  if (!ticket) {
    throw new Error(`No existe el ticket ${ticketId} en el tablero.`);
  }

  const validacion = validarTransicion(ticket, estado);

  if (!validacion.permitido) {
    throw new Error(validacion.motivo);
  }

  const ocurridoEn = new Date().toISOString();
  const historial = [
    ...(ticket.historial ?? []),
    {
      estado_anterior: ticket.estado,
      estado_nuevo: estado,
      actor: actor ?? { id: 0, nombre: "Sistema" },
      ocurrido_en: ocurridoEn,
    },
  ];

  return tickets.map((item) =>
    item.id === ticketId
      ? {
          ...item,
          estado,
          status_id: ESTADO_A_STATUS_ID[estado],
          updated_at: ocurridoEn,
          historial,
        }
      : item,
  );
}

const siguienteFolio = (tickets) => {
  const maximo = tickets.reduce((mayor, ticket) => {
    const numero = Number(String(ticket.folio).replace(/\D/g, ""));

    return Number.isFinite(numero) ? Math.max(mayor, numero) : mayor;
  }, 100);

  return `SCR-${maximo + 1}`;
};

/**
 * Crea un ticket nuevo con el contrato completo (mismo shape que los mocks).
 * @param {Array} tickets
 * @param {Object} datos
 */
export function crearTicket(tickets, datos) {
  const responsable = equipoPorId.get(Number(datos.responsable_id)) ?? null;
  const prioridadClave = PRIORIDADES[datos.prioridad] ? datos.prioridad : "media";
  const estado = ORDEN_COLUMNAS.includes(datos.estado) ? datos.estado : "todo";
  const ahora = new Date().toISOString();

  const nuevo = {
    id: Math.max(0, ...tickets.map((ticket) => ticket.id)) + 1,
    folio: siguienteFolio(tickets),
    titulo: String(datos.titulo ?? "").trim(),
    descripcion: String(datos.descripcion ?? "").trim(),
    company_id: 1,
    system_id: SISTEMA_CORE.id,
    sistema: SISTEMA_CORE,
    category_id: 11,
    categoria: { id: 11, nombre: "Frontend" },
    etiqueta: {
      id: Math.max(0, ...tickets.map((ticket) => ticket.etiqueta?.id ?? 0)) + 1,
      nombre: String(datos.etiqueta ?? "General").trim(),
      color: "slate",
    },
    prioridad: { clave: prioridadClave, ...PRIORIDADES[prioridadClave] },
    estado,
    status_id: ESTADO_A_STATUS_ID[estado],
    responsable_id: responsable?.id ?? null,
    responsable: responsable
      ? {
          id: responsable.id,
          nombre: responsable.nombre,
          apellido: responsable.apellido,
          nombre_completo: `${responsable.nombre} ${responsable.apellido}`,
          iniciales: `${responsable.nombre.charAt(0)}${responsable.apellido.charAt(0)}`,
          rol: responsable.rol,
          color: responsable.color,
          email: responsable.email,
        }
      : null,
    story_points: Math.max(1, Math.min(13, Number(datos.story_points) || 3)),
    sprint_id: 14,
    etiquetas: [String(datos.etiqueta ?? "General").trim()],
    created_at: ahora,
    updated_at: ahora,
    due_at: aISO(sumarDias(new Date(), 7)),
    historial: [
      {
        estado_anterior: null,
        estado_nuevo: estado,
        actor: { id: 0, nombre: "Sistema" },
        ocurrido_en: ahora,
      },
    ],
  };

  return [nuevo, ...tickets];
}

/* --------------------------------------------------------------------------
 * Contratos hacia agentes externos (API / Webhooks)
 * ----------------------------------------------------------------------- */

/**
 * Serializa un ticket al contrato estable de agentes: snake_case, fechas ISO,
 * sin utilidades de UI. Es la forma exacta que deben ver la API y los webhooks.
 */
export function serializarTicketParaAgente(ticket) {
  return {
    id: ticket.id,
    folio: ticket.folio,
    titulo: ticket.titulo,
    descripcion: ticket.descripcion,
    company_id: ticket.company_id,
    sprint_id: ticket.sprint_id,
    system_id: ticket.system_id,
    sistema: ticket.sistema?.nombre ?? null,
    category_id: ticket.category_id,
    categoria: ticket.categoria?.nombre ?? null,
    etiqueta: ticket.etiqueta?.nombre ?? null,
    prioridad: ticket.prioridad?.clave ?? null,
    prioridad_rango: ticket.prioridad?.rango ?? null,
    estado: ticket.estado,
    status_id: ticket.status_id,
    story_points: ticket.story_points,
    responsable_id: ticket.responsable_id,
    responsable: ticket.responsable?.nombre_completo ?? null,
    created_at: ticket.created_at,
    updated_at: ticket.updated_at,
    due_at: ticket.due_at,
  };
}

/**
 * Snapshot completo del sprint para consumo de agentes: métricas + tickets.
 * @param {{ tickets: Array, sprint: Object }} estado
 */
export function crearSnapshotParaAgente({ tickets, sprint }) {
  const metricas = calcularMetricasTablero(tickets);

  return {
    schema_version: ESQUEMA_VERSION,
    generated_at: new Date().toISOString(),
    source: "panel-ticket/operacion",
    sprint: {
      id: sprint.id,
      nombre: sprint.nombre,
      estado: sprint.estado,
      inicio: sprint.inicio,
      fin: sprint.fin,
      dias_restantes: diasRestantesSprint(sprint),
      objetivo: sprint.objetivo,
    },
    metricas: {
      total_tickets: metricas.totalTickets,
      story_points: metricas.storyPointsTotales,
      progreso: Number(metricas.progreso.toFixed(4)),
      por_columna: Object.fromEntries(
        Object.entries(metricas.porColumna).map(([estado, valor]) => [
          estado,
          { tickets: valor.total, story_points: valor.storyPoints },
        ]),
      ),
    },
    tickets: tickets.map(serializarTicketParaAgente),
  };
}

let contadorEventos = 0;

/** Sobre de evento para webhooks (idempotencia por `event_id`). */
export function crearEventoWebhook({ tipo, ticket, actor = null }) {
  contadorEventos += 1;

  return {
    event_id: `evt_${Date.now()}_${contadorEventos}`,
    evento: tipo,
    ocurrido_en: new Date().toISOString(),
    actor: actor ?? { id: 0, nombre: "Sistema" },
    data: serializarTicketParaAgente(ticket),
  };
}

/**
 * Contrato público previsto para la integración. La UI del monitor de agentes
 * (fase posterior) y la documentación de integración consumen este objeto.
 */
export const CONTRATO_AGENTES = {
  version: ESQUEMA_VERSION,
  endpoints: [
    {
      metodo: "GET",
      ruta: "/api/v1/sprints/{sprintId}/board",
      descripcion: "Tablero agrupado por columna con conteo y story points.",
    },
    {
      metodo: "GET",
      ruta: "/api/v1/tickets?estado=in_progress&responsable_id={id}",
      descripcion: "Consulta filtrada de tickets con el contrato serializado.",
    },
    {
      metodo: "GET",
      ruta: "/api/v1/sprints/{sprintId}/metrics",
      descripcion: "Métricas del sprint: puntos comprometidos, completados y progreso.",
    },
    {
      metodo: "POST",
      ruta: "/api/v1/tickets/{folio}/transitions",
      descripcion: "Transición de estado validando reglas Scrum y autoría del actor.",
    },
  ],
  webhooks: [
    {
      evento: "ticket.estado_cambiado",
      payload: "Evento con event_id, actor y ticket serializado.",
    },
    {
      evento: "sprint.cerrado",
      payload: "Resumen de métricas comprometidas y completadas.",
    },
  ],
};

/* --------------------------------------------------------------------------
 * Store observable (fuente única de verdad para UI y agentes)
 * ----------------------------------------------------------------------- */

/**
 * Store mínimo con API de suscripción. Sustituir los mocks por la API real
 * solo requiere reemplazar la carga inicial; la UI depende de estos métodos.
 * @param {{ tickets: Array, sprint: Object }} configuracion
 */
export function crearScrumStore({ tickets, sprint, onEvento = null }) {
  let estado = {
    tickets,
    sprint,
    version: 0,
    actualizadoEn: new Date().toISOString(),
  };
  const suscriptores = new Set();

  const notificar = () => {
    suscriptores.forEach((suscriptor) => suscriptor());
  };

  const publicar = (siguiente, evento) => {
    estado = { ...siguiente, version: estado.version + 1, actualizadoEn: new Date().toISOString() };
    notificar();

    if (evento && onEvento) onEvento(evento);
  };

  return {
    getSnapshot: () => estado,
    subscribe: (suscriptor) => {
      suscriptores.add(suscriptor);

      return () => suscriptores.delete(suscriptor);
    },
    moverTicket: ({ ticketId, estado: estadoDestino, actor = null }) => {
      const ticketsActualizados = moverTicket(estado.tickets, {
        ticketId,
        estado: estadoDestino,
        actor,
      });
      const ticket = ticketsActualizados.find((item) => item.id === ticketId);

      publicar(
        { ...estado, tickets: ticketsActualizados },
        crearEventoWebhook({ tipo: "ticket.estado_cambiado", ticket, actor }),
      );

      return ticket;
    },
    agregarTicket: (datos) => {
      const ticketsActualizados = crearTicket(estado.tickets, datos);

      publicar(
        { ...estado, tickets: ticketsActualizados },
        crearEventoWebhook({
          tipo: "ticket.creado",
          ticket: ticketsActualizados[0],
          actor: { id: 11, nombre: "Ana Ruiz" },
        }),
      );

      return ticketsActualizados[0];
    },
    snapshotAgente: () => crearSnapshotParaAgente(estado),
  };
}

/** Instancia compartida por la aplicación (mock de Fase 1). */
export const scrumStore = crearScrumStore({
  tickets: TICKETS_INICIALES,
  sprint: obtenerSprintActivo(),
});

export const obtenerEquipo = () => EQUIPO;
