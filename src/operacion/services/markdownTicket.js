/**
 * Arma el Markdown que se copia al portapapeles.
 *
 * El destino habitual es un agente de IA, así que el documento debe poder
 * entenderse solo: título, datos de ubicación del ticket y la descripción
 * completa con sus bloques (objetivo, cambios, criterios de aceptación).
 * No se "limpia" ni se reformatea la descripción: se copia tal cual está
 * guardada, para que el agente reciba exactamente lo que se revisó aquí.
 */
const texto = (valor) => (valor === null || valor === undefined ? "" : String(valor).trim());

/** Los adjuntos llegan con distinto nombre de campo según el origen. */
const nombreDeAdjunto = (adjunto, indice) =>
  texto(adjunto?.nombre_archivo ?? adjunto?.nombre ?? adjunto?.archivo ?? adjunto?.file_name) || `Adjunto ${indice + 1}`;

const urlDeAdjunto = (adjunto) => texto(adjunto?.url ?? adjunto?.download_url);

const listarMedios = (adjuntos) => {
  const vistos = new Set();
  const medios = [];

  (Array.isArray(adjuntos) ? adjuntos : []).forEach((adjunto, indice) => {
    const url = urlDeAdjunto(adjunto);

    // Un medio sin URL no le sirve al agente: no hay nada que abrir.
    if (!url || vistos.has(url)) {
      return;
    }

    vistos.add(url);
    medios.push({ nombre: nombreDeAdjunto(adjunto, indice), url });
  });

  return medios;
};

export function construirMarkdownTicket(ticket = {}, mensajes = []) {
  const titulo = texto(ticket.titulo) || texto(ticket.folio) || "Ticket";
  const lineas = [`# ${titulo}`, ""];

  const sistema = [texto(ticket.sistema), texto(ticket.categoria)].filter(Boolean).join(" / ");
  const datos = [
    ["Folio", texto(ticket.folio)],
    ["Sistema", sistema],
    ["Prioridad", texto(ticket.prioridad)],
    ["Estado", texto(ticket.estado)],
    ["Cliente", texto(ticket.cliente)],
    ["Vence", texto(ticket.vence)],
  ].filter(([, valor]) => valor !== "");

  if (datos.length > 0) {
    datos.forEach(([etiqueta, valor]) => lineas.push(`- **${etiqueta}:** ${valor}`));
    lineas.push("");
  }

  lineas.push(texto(ticket.descripcion) || "_Sin descripción._");

  /*
   * Los medios van al final y con URL absoluta: el agente que reciba este
   * Markdown no tiene sesión en el panel, así que un enlace relativo no le
   * sirve. Se incluyen los del ticket y los de toda la conversación, sin
   * repetir la misma URL.
   */
  const medios = listarMedios([
    ...(Array.isArray(ticket.adjuntos) ? ticket.adjuntos : []),
    ...(Array.isArray(mensajes) ? mensajes.flatMap((mensaje) => (Array.isArray(mensaje?.adjuntos) ? mensaje.adjuntos : [])) : []),
  ]);

  if (medios.length > 0) {
    lineas.push("", `**Medios adjuntos (${medios.length}):**`, "");

    medios.forEach((medio) => {
      lineas.push(`- ${medio.nombre} — ${medio.url}`);
    });
  }

  return `${lineas.join("\n").trim()}\n`;
}

export default construirMarkdownTicket;
