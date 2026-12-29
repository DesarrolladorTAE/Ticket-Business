import http from "../../services/axiosCliente";
import {
  normalizarAgente,
  normalizarCliente,
  normalizarMensaje,
  normalizarTicket,
} from "./adapters";

/**
 * Única puerta hacia la API Laravel. Cada función devuelve datos ya
 * normalizados; los componentes nunca leen envoltorios `{ success, data }`.
 */

const extraer = (respuesta) => respuesta?.data?.data ?? respuesta?.data ?? null;

const extraerLista = (respuesta) => {
  const valor = extraer(respuesta);

  return Array.isArray(valor) ? valor : [];
};

const extraerPaginado = (respuesta) => {
  const cuerpo = respuesta?.data ?? {};

  return {
    filas: Array.isArray(cuerpo.data) ? cuerpo.data : [],
    paginacion: cuerpo.pagination ?? null,
  };
};

/* ---------------------------------- Tickets -------------------------------- */

export const listarTickets = async (opciones) => {
  const respuesta = await http.get("/tickets", opciones ? { params: opciones } : undefined);

  return extraerLista(respuesta).map(normalizarTicket);
};

export const obtenerTicket = async (id) => {
  const respuesta = await http.get(`/tickets/${id}`);

  return normalizarTicket(extraer(respuesta));
};

/**
 * Enlaces de los medios del ticket con vigencia de un día, para el Markdown
 * que se copia a un agente de IA.
 */
export const listarMediosTicket = async (folio) => {
  const respuesta = await http.get(`/tickets/${folio}/media-links`);
  const filas = extraerLista(respuesta);

  return filas.map((fila) => ({
    nombre_archivo: fila.nombre_archivo ?? fila.nombre ?? "Adjunto",
    url: fila.url ?? fila.download_url ?? "",
  }));
};

export const crearTicket = async (formData) => {
  const respuesta = await http.post("/tickets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return normalizarTicket(extraer(respuesta));
};

/**
 * Redacción asistida del alta de ticket.
 *
 * Envía el relato libre a `POST /ai/tickets/draft`; el backend lo corrige y
 * lo estructura con el gestor de IA. No crea nada: devuelve un borrador
 * editable para revisarlo en el formulario.
 */
/** Corte del navegador para el asistente; queda por debajo del 504 del proxy. */
const ESPERA_MAXIMA_IA = 50000;

/**
 * Traduce el fallo del asistente a algo que la persona pueda accionar.
 * Un 504 de Nginx llega sin cabeceras CORS, así que el navegador lo reporta
 * como "Network Error" y no como respuesta HTTP: ambos casos son el mismo.
 */
const mensajeAsistente = (fallo) => {
  const estado = fallo?.response?.status;
  const mensajeServidor = fallo?.response?.data?.message;
  const sinRespuesta =
    !fallo?.response || fallo?.message === "Network Error" || fallo?.code === "ERR_NETWORK";

  if (fallo?.code === "ECONNABORTED" || estado === 504 || sinRespuesta) {
    return "El asistente tardó más de lo permitido y el servidor cortó la conexión. Tu texto sigue ahí: intenta de nuevo en unos segundos o cambia a Formulario para escribirlo a mano.";
  }

  return mensajeServidor ?? "No fue posible ordenar el texto. Intenta de nuevo.";
};

export const mejorarTicketConIa = async (texto) => {
  let respuesta;

  try {
    respuesta = await http.post("/ai/tickets/draft", { texto }, { timeout: ESPERA_MAXIMA_IA });
  } catch (fallo) {
    throw new Error(mensajeAsistente(fallo), { cause: fallo });
  }

  const datos = extraer(respuesta) ?? {};

  return {
    titulo: typeof datos.titulo === "string" ? datos.titulo : "",
    descripcion: typeof datos.descripcion === "string" ? datos.descripcion : "",
    resumen: typeof datos.resumen === "string" ? datos.resumen : "",
  };
};
export const actualizarTicket = async (id, payload) => {
  const respuesta = await http.patch(`/tickets/${id}`, payload);

  return normalizarTicket(extraer(respuesta));
};

export const cambiarEstadoTicket = async (id, statusId, position, feedback) => {
  const payload = { status_id: statusId };

  if (Number.isInteger(position)) payload.position = position;
  if (feedback) payload.feedback = feedback;

  const respuesta = await http.patch(`/tickets/${id}/status`, payload);

  return normalizarTicket(extraer(respuesta));
};

export const asignarResponsables = async (id, userIds, principalId = null) => {
  const payload = { user_ids: userIds };

  if (principalId) payload.principal_id = principalId;

  const respuesta = await http.patch(`/tickets/${id}/assign-responsible`, payload);

  return normalizarTicket(extraer(respuesta));
};

export const asignarResponsable = (id, responsableId) =>
  asignarResponsables(id, [responsableId], responsableId);

export const tomarTicket = (id) => http.post(`/tickets/${id}/take`);
export const resolverTicket = (id) => http.post(`/tickets/${id}/resolve`);
export const liberarTicket = (id) => http.post(`/tickets/${id}/release`);
export const ocultarTicket = (id) => http.post(`/tickets/${id}/mute`);
export const restaurarTicket = (id) => http.delete(`/tickets/${id}/mute`);
export const eliminarTicket = (id) => http.delete(`/tickets/${id}`);
export const agentesDisponibles = async (id) =>
  extraerLista(await http.get(`/tickets/${id}/available-agents`));

export const tableroTickets = async () => {
  const respuesta = await http.get("/tickets-dashboard");

  return extraer(respuesta) ?? null;
};

/* --------------------------------- Mensajes -------------------------------- */

export const obtenerBitacora = async (ticketId) =>
  extraer(await http.get(`/tickets/${ticketId}/bitacora`));

export const listarMensajes = async (ticketId) => {
  const respuesta = await http.get(`/tickets/${ticketId}/messages`);

  return extraerLista(respuesta).map(normalizarMensaje);
};

export const enviarMensaje = async (ticketId, { message, visibility = "public" }) => {
  const respuesta = await http.post(`/tickets/${ticketId}/messages`, { message, visibility });

  return extraer(respuesta);
};

/**
 * Adjunta un archivo (cualquier formato) a un mensaje existente.
 * El backend lo guarda en Google Drive y devuelve las URLs firmadas.
 */
export const subirAdjunto = async (ticketId, messageId, archivo) => {
  const formData = new FormData();

  formData.append("ticket_id", ticketId);
  formData.append("message_id", messageId);
  formData.append("archivo", archivo);

  const respuesta = await http.post("/ticket-attachments", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return extraer(respuesta);
};

/* --------------------------------- Etiquetas ------------------------------- */

export const listarEtiquetas = async () => extraerLista(await http.get("/ticket-tags"));

export const crearEtiqueta = (payload) => http.post("/ticket-tags", payload);
export const actualizarEtiqueta = (id, payload) => http.put(`/ticket-tags/${id}`, payload);
export const eliminarEtiqueta = (id) => http.delete(`/ticket-tags/${id}`);

export const listarEtiquetasDeTicket = async (ticketId) =>
  extraerLista(await http.get(`/tickets/${ticketId}/tags`));

export const asignarEtiqueta = (ticketId, etiquetaId) =>
  http.post(`/tickets/${ticketId}/tags`, { ticket_tag_id: etiquetaId });

export const quitarEtiqueta = (ticketId, etiquetaId) =>
  http.delete(`/tickets/${ticketId}/tags/${etiquetaId}`);

/* ------------------------------- Catálogos base ---------------------------- */

export const listarEstados = async () => extraerLista(await http.get("/ticket-statuses"));
export const listarPrioridades = async () => extraerLista(await http.get("/ticket-priorities"));

export const listarSistemas = async () => extraerLista(await http.get("/systems"));
export const listarOpcionesSistemas = async () => extraerLista(await http.get("/systems/options"));
export const crearSistema = (payload) => http.post("/systems", payload);
export const actualizarSistema = (id, payload) => http.put(`/systems/${id}`, payload);
export const eliminarSistema = (id) => http.delete(`/systems/${id}`);

export const listarSecciones = async () => extraerLista(await http.get("/ticket-categories"));
export const crearSeccion = (payload) => http.post("/ticket-categories", payload);
export const actualizarSeccion = (id, payload) => http.put(`/ticket-categories/${id}`, payload);
export const eliminarSeccion = (id) => http.delete(`/ticket-categories/${id}`);

/* --------------------------------- Personas -------------------------------- */

export const listarClientes = async () => {
  const respuesta = await http.get("/clients/summary");
  const cuerpo = extraer(respuesta) ?? {};

  return {
    resumen: respuesta?.data?.summary ?? {},
    filas: (cuerpo ?? []).map(normalizarCliente),
  };
};

export const crearCliente = (payload) => http.post("/clients", payload);
export const actualizarCliente = (id, payload) => http.patch(`/clients/${id}`, payload);
export const cambiarEstadoCliente = (id, status) => http.patch(`/clients/${id}/status`, { status });
export const eliminarCliente = (id) => http.delete(`/clients/${id}`);

export const listarAgentes = async () => {
  const respuesta = await http.get("/agents/summary");
  const cuerpo = respuesta?.data ?? {};

  return {
    resumen: cuerpo.summary ?? {},
    permisos: cuerpo.permissions ?? null,
    filas: (Array.isArray(cuerpo.data) ? cuerpo.data : []).map(normalizarAgente),
  };
};

export const crearAgente = (payload) => http.post("/agents", payload);
export const actualizarAgente = (id, payload) => http.patch(`/agents/${id}`, payload);
export const cambiarRolAgente = (id, role) => http.patch(`/agents/${id}/role`, { role });
export const cambiarEstadoAgente = (id, status) => http.patch(`/agents/${id}/status`, { status });
export const eliminarAgente = (id) => http.delete(`/agents/${id}`);
export const listarMiembrosSoporte = async () => extraerLista(await http.get("/support-members"));

export const listarGruposSoporte = async () => extraerLista(await http.get("/support-groups"));
export const crearGrupoSoporte = (payload) => http.post("/support-groups", payload);
export const actualizarGrupoSoporte = (id, payload) => http.put(`/support-groups/${id}`, payload);
export const eliminarGrupoSoporte = (id) => http.delete(`/support-groups/${id}`);
export const agregarAgenteGrupo = (id, userId) =>
  http.post(`/support-groups/${id}/agents`, { user_id: userId });
export const quitarAgenteGrupo = (id, userId) =>
  http.delete(`/support-groups/${id}/agents/${userId}`);

/* --------------------------------- Empresa --------------------------------- */

export const listarEmpresas = async () => {
  const respuesta = await http.get("/companies");
  const cuerpo = extraer(respuesta);
  const filas = Array.isArray(cuerpo) ? cuerpo : cuerpo ? [cuerpo] : [];

  return filas;
};

export const actualizarEmpresa = async (id, payload) => {
  const respuesta = await http.put(`/companies/${id}`, payload);

  return extraer(respuesta);
};

export const crearEmpresa = async (payload) => {
  const respuesta = await http.post("/companies", payload);

  return extraer(respuesta);
};

/* --------------------------------- Perfil ---------------------------------- */

export const obtenerPerfil = async () => {
  const respuesta = await http.get("/profile");

  return respuesta?.data?.user ?? null;
};

export const actualizarPerfil = (payload) => http.put("/profile", payload);
export const actualizarContrasena = (payload) => http.put("/profile/password", payload);
export const actualizarPreferenciaMensaje = (valor) =>
  http.patch("/profile/message-preference", { default_internal_note: valor });
/** Preferencias del tablero por usuario: filtro de vigencia y orden. */
export const actualizarPreferenciasTablero = (payload) =>
  http.patch("/profile/board-preferences", payload);
export const actualizarAvatar = (archivo) => {
  const datos = new FormData();
  datos.append("avatar", archivo);

  return http.post("/profile/avatar", datos, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

/* --------------------------------- Métricas -------------------------------- */

export const resumenMetricas = async ({ desde, hasta } = {}) => {
  const respuesta = await http.get("/general-metrics/summary", {
    params: { date_from: desde, date_to: hasta },
  });

  return respuesta?.data ?? null;
};

/* ------------------------------- API externa ------------------------------- */

const normalizarTokenApi = (fila) => ({
  ...fila,
  active: fila.active ?? fila.is_active ?? fila.activo ?? Number(fila.status) === 1,
  system_name: fila.system_name ?? fila.system?.nombre ?? null,
});

export const listarTokensApi = async (params = {}) => {
  const { filas, paginacion } = extraerPaginado(await http.get("/external-api/tokens", { params }));

  return { filas: filas.map(normalizarTokenApi), paginacion };
};

export const crearTokenApi = async (payload) => {
  const respuesta = await http.post("/external-api/tokens", payload);

  return respuesta?.data ?? null;
};

export const cambiarEstadoToken = (id, activo) =>
  http.patch(`/external-api/tokens/${id}/${activo ? "activate" : "deactivate"}`);

export const obtenerDocumentacionApi = async () => {
  const respuesta = await http.get("/external-api/documentation");

  return respuesta?.data ?? null;
};

const normalizarLogApi = (fila) => ({
  ...fila,
  endpoint: fila.endpoint ?? fila.path ?? fila.url ?? null,
  system_name: fila.system_name ?? fila.system?.nombre ?? null,
  token_name: fila.token_name ?? fila.token?.name ?? null,
  duration_ms: fila.duration_ms ?? fila.duration ?? null,
});

export const listarLogsApi = async (params = {}) => {
  const { filas, paginacion } = extraerPaginado(await http.get("/external-api/logs", { params }));

  return { filas: filas.map(normalizarLogApi), paginacion };
};

export const resumenLogsApi = async (params = {}) => {
  const respuesta = await http.get("/external-api/logs/summary", { params });

  return respuesta?.data?.summary ?? null;
};
