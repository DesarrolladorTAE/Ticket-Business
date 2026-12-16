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

export function construirMarkdownTicket(ticket = {}) {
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

  return `${lineas.join("\n").trim()}\n`;
}

export default construirMarkdownTicket;
