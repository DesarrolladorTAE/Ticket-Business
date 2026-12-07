import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const clamp = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

const UMBRAL_ARRASTRE = 6;
const RESORTE = { rigidez: 520, amortiguacion: 24 };
const RESORTE_ENTREGA = { rigidez: 920, amortiguacion: 44 };

const prefiereMenosMovimiento = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const indiceEnPunto = (columnaId, y, ticketId) => {
  const columna = document.querySelector(`[data-columna-id="${columnaId}"]`);

  if (!columna) return 0;

  const hueco = columna.querySelector("[data-hueco]");
  const cajaHueco = hueco?.getBoundingClientRect() ?? null;
  const ajuste = cajaHueco ? cajaHueco.height + 8 : 0;

  const tarjetas = Array.from(columna.querySelectorAll("[data-ticket-id]")).filter(
    (tarjeta) => tarjeta.getAttribute("data-ticket-id") !== String(ticketId),
  );

  let indice = 0;

  for (const tarjeta of tarjetas) {
    const caja = tarjeta.getBoundingClientRect();
    // El hueco ocupa espacio: se descuenta para medir el layout real.
    const arriba = cajaHueco && caja.top > cajaHueco.top ? caja.top - ajuste : caja.top;

    if (y > arriba + caja.height / 2) indice += 1;
    else break;
  }

  return indice;
};
const columnaEnPunto = (x, y) => {
  const columnas = Array.from(document.querySelectorAll("[data-columna-id]"));
  let mejor = null;
  let menorDistancia = Infinity;

  for (const columna of columnas) {
    const caja = columna.getBoundingClientRect();

    if (y < caja.top || y > caja.bottom) continue;

    const distancia =
      x < caja.left ? caja.left - x : x > caja.right ? x - caja.right : 0;

    if (distancia < menorDistancia && distancia <= 24) {
      menorDistancia = distancia;
      mejor = columna;
    }
  }

  if (mejor) return mejor.getAttribute("data-columna-id");

  const nodo = document.elementFromPoint(x, y);

  return nodo?.closest?.("[data-columna-id]")?.getAttribute("data-columna-id") ?? null;
};
/**
 * Arrastre de tarjetas con física de resorte.
 *
 * El nodo flotante nunca se re-renderiza por frame: el bucle escribe
 * `transform` directamente en el DOM. La "gelatina" surge del retraso entre el
 * puntero y la tarjeta (el resorte va detrás), convertido en rotación y
 * estiramiento proporcionales a ese desfase.
 *
 * @param {{
 *   habilitado: boolean,
 *   onSoltar: (ticket: object, columnaId: string) => void,
 *   contenedorRef: { current: HTMLElement|null },
 * }} opciones
 */
export function useArrastreTicket({ habilitado, onSoltar, onArrastrar, contenedorRef }) {
  const [arrastre, setArrastre] = useState(null);
  const [columnaDestino, setColumnaDestino] = useState(null);
  const [indiceDestino, setIndiceDestino] = useState(null);

  const overlayRef = useRef(null);
  const estadoRef = useRef(null);
  const candidatoRef = useRef(null);
  const frameRef = useRef(0);
  const temporizadorRef = useRef(null);
  const ultimoPuntoRef = useRef({ x: 0, y: 0 });
  const habilitadoRef = useRef(habilitado);
  const onSoltarRef = useRef(onSoltar);
  const onArrastrarRef = useRef(onArrastrar);
  const reducidoRef = useRef(prefiereMenosMovimiento());

  useEffect(() => {
    habilitadoRef.current = habilitado;
    onSoltarRef.current = onSoltar;
    onArrastrarRef.current = onArrastrar;
  }, [habilitado, onSoltar, onArrastrar]);

  // Posición inicial antes del primer pintado; después solo manda la física.
  useLayoutEffect(() => {
    if (!arrastre || !overlayRef.current) return;

    const estado = estadoRef.current;
    const posicion = estado ? estado.pos : { x: arrastre.x, y: arrastre.y };

    overlayRef.current.style.transform = `translate3d(${posicion.x}px, ${posicion.y}px, 0)`;
  }, [arrastre]);

  useEffect(() => {
    const aplicarTransformacion = () => {
      const nodo = overlayRef.current;
      const estado = estadoRef.current;

      if (!nodo || !estado) return;

      const factor = reducidoRef.current ? 0 : 1;
      const vertical = Math.abs(estado.velPuntero.y) > Math.abs(estado.velPuntero.x);
      const escalaX = 1 + (vertical ? estado.estira * 0.35 : estado.estira) * factor;
      const escalaY = 1 + (vertical ? estado.estira : -estado.estira * 0.65) * factor;
      const rotacion = clamp(estado.rot, -10, 10) * factor;

      nodo.style.transform = `translate3d(${estado.pos.x}px, ${estado.pos.y}px, 0) rotate(${rotacion}deg) scale(${escalaX}, ${escalaY})`;
    };

    const paso = (ahora) => {
      const estado = estadoRef.current;

      if (!estado) return;

      const delta = Math.min(0.032, Math.max(0.008, (ahora - estado.ultimo) / 1000));
      const { rigidez, amortiguacion } = estado.entregando ? RESORTE_ENTREGA : RESORTE;

      estado.ultimo = ahora;

      const aceleracionX = (estado.target.x - estado.pos.x) * rigidez - estado.vel.x * amortiguacion;
      const aceleracionY = (estado.target.y - estado.pos.y) * rigidez - estado.vel.y * amortiguacion;

      estado.vel.x += aceleracionX * delta;
      estado.vel.y += aceleracionY * delta;
      estado.pos.x += estado.vel.x * delta;
      estado.pos.y += estado.vel.y * delta;

      const objetivoRotacion = clamp(estado.velPuntero.x * 0.009, -9, 9);
      const rapidez = Math.hypot(estado.velPuntero.x, estado.velPuntero.y);
      const objetivoEstiramiento = clamp(rapidez * 0.000055, 0, 0.085);

      estado.rotVel += ((objetivoRotacion - estado.rot) * 240 - estado.rotVel * 15) * delta;
      estado.rot += estado.rotVel * delta;

      estado.estiraVel += ((objetivoEstiramiento - estado.estira) * 260 - estado.estiraVel * 14) * delta;
      estado.estira += estado.estiraVel * delta;

      // La velocidad decae sola: al detener el cursor, el resorte devuelve la
      // tarjeta con sobreoscilación (efecto gelatina).
      const decaimiento = Math.exp(-delta * 5.5);

      estado.velPuntero.x *= decaimiento;
      estado.velPuntero.y *= decaimiento;

      aplicarTransformacion();

      const contenedor = contenedorRef?.current;

      if (contenedor && estado.arrastrando && !estado.entregando) {
        const caja = contenedor.getBoundingClientRect();
        const { x } = ultimoPuntoRef.current;
        const margen = 64;

        if (x > caja.right - margen) contenedor.scrollBy({ left: 14 });
        else if (x < caja.left + margen) contenedor.scrollBy({ left: -14 });
      }

      frameRef.current = requestAnimationFrame(paso);
    };

    const limpiar = () => {
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(temporizadorRef.current);
      frameRef.current = 0;
      estadoRef.current = null;
      candidatoRef.current = null;
      document.body.style.removeProperty("user-select");
      setArrastre(null);
      setColumnaDestino(null);
    };

    const finalizar = () => {
      const nodo = overlayRef.current;

      if (nodo) {
        nodo.style.transition = "opacity 130ms ease";
        nodo.style.opacity = "0";
      }

      temporizadorRef.current = window.setTimeout(limpiar, 170);
    };

    const volverAlOrigen = () => {
      const estado = estadoRef.current;

      if (!estado) {
        limpiar();
        return;
      }

      estado.entregando = true;
      estado.arrastrando = false;
      estado.target = { ...estado.origen };
      setArrastre((previo) => (previo ? { ...previo, soltando: true } : previo));
      window.setTimeout(finalizar, 230);
    };

    const alMover = (evento) => {
      const candidato = candidatoRef.current;

      if (!candidato) return;

      ultimoPuntoRef.current = { x: evento.clientX, y: evento.clientY };

      if (!estadoRef.current) {
        const distancia = Math.hypot(evento.clientX - candidato.x, evento.clientY - candidato.y);

        if (distancia < UMBRAL_ARRASTRE) return;

        const rect = candidato.rect;

        estadoRef.current = {
          pos: { x: rect.left, y: rect.top },
          target: { x: rect.left, y: rect.top },
          vel: { x: 0, y: 0 },
          velPuntero: { x: 0, y: 0 },
          rot: 0,
          rotVel: 0,
          estira: 0,
          estiraVel: 0,
          ultimoEvento: performance.now(),
          ultimoX: evento.clientX,
          ultimoY: evento.clientY,
          origen: { x: rect.left, y: rect.top },
          offsetX: candidato.offsetX,
          offsetY: candidato.offsetY,
          ultimo: performance.now(),
          arrastrando: true,
          entregando: false,
          columnaDestino: null,
          indice: 0,
        };

        document.body.style.userSelect = "none";
        onArrastrarRef.current?.();
        setArrastre({
          ticket: candidato.ticket,
          ancho: rect.width,
          alto: rect.height,
          x: rect.left,
          y: rect.top,
          soltando: false,
        });
        frameRef.current = requestAnimationFrame(paso);
      }

      const estado = estadoRef.current;

      if (!estado) return;

      const ahora = performance.now();
      const deltaEvento = Math.max(8, ahora - estado.ultimoEvento);
      const velocidadX = ((evento.clientX - estado.ultimoX) / deltaEvento) * 1000;
      const velocidadY = ((evento.clientY - estado.ultimoY) / deltaEvento) * 1000;

      estado.velPuntero.x = estado.velPuntero.x * 0.62 + velocidadX * 0.38;
      estado.velPuntero.y = estado.velPuntero.y * 0.62 + velocidadY * 0.38;
      estado.ultimoEvento = ahora;
      estado.ultimoX = evento.clientX;
      estado.ultimoY = evento.clientY;

      estado.target = {
        x: evento.clientX - estado.offsetX,
        y: evento.clientY - estado.offsetY,
      };

      const destino = columnaEnPunto(evento.clientX, evento.clientY);

      if (!destino) {
        estado.columnaDestino = null;
        estado.indice = 0;
        setColumnaDestino(null);
        setIndiceDestino(null);
        return;
      }

      if (destino !== estado.columnaDestino) {
        estado.columnaDestino = destino;
        estado.indice = indiceEnPunto(destino, evento.clientY, candidato.ticket.id);
        setColumnaDestino(destino);
        setIndiceDestino(estado.indice);
        return;
      }

      // Avance por umbrales: el hueco se mueve de uno en uno y el índice
      // aplicado coincide siempre con el hueco visible.
      const columna = document.querySelector(`[data-columna-id="${destino}"]`);
      const cajaHueco = columna?.querySelector("[data-hueco]")?.getBoundingClientRect();
      const total = columna
        ? Array.from(columna.querySelectorAll("[data-ticket-id]")).filter(
            (tarjeta) => tarjeta.getAttribute("data-ticket-id") !== String(candidato.ticket.id),
          ).length
        : 0;

      if (cajaHueco) {
        if (evento.clientY < cajaHueco.top - 6 && estado.indice > 0) {
          estado.indice -= 1;
        } else if (evento.clientY > cajaHueco.bottom + 6 && estado.indice < total) {
          estado.indice += 1;
        }
      }

      setColumnaDestino((previo) => (previo === destino ? previo : destino));
      setIndiceDestino((previo) => (previo === estado.indice ? previo : estado.indice));
    };

    const alSoltar = (evento) => {
      const candidato = candidatoRef.current;
      const estado = estadoRef.current;

      document.body.style.removeProperty("user-select");

      if (!candidato || !estado) {
        limpiar();
        return;
      }

      const destino = columnaEnPunto(evento.clientX, evento.clientY);

      if (!destino) {
        volverAlOrigen();
        return;
      }

      const nodoColumna = document.querySelector(`[data-columna-id="${destino}"]`);
      const caja = nodoColumna?.getBoundingClientRect();
      const indice = estado.indice ?? 0;

      estado.entregando = true;
      estado.arrastrando = false;

      if (caja && nodoColumna) {
        const tarjetas = Array.from(nodoColumna.querySelectorAll("[data-ticket-id]")).filter(
          (tarjeta) => tarjeta.getAttribute("data-ticket-id") !== String(candidato.ticket.id),
        );
        const referencia = tarjetas[indice];
        const ultima = tarjetas[tarjetas.length - 1];
        const y = referencia
          ? referencia.getBoundingClientRect().top
          : ultima
            ? ultima.getBoundingClientRect().bottom + 8
            : caja.top + 46;

        estado.target = { x: caja.left + 12, y };
      }

      setArrastre((previo) => (previo ? { ...previo, soltando: true } : previo));
      setColumnaDestino(null);
      setIndiceDestino(null);

      onArrastrarRef.current?.();
      onSoltarRef.current?.(candidato.ticket, destino, indice, candidato.columnaOrigen);

      window.setTimeout(finalizar, 250);
    };

    window.addEventListener("pointermove", alMover);
    window.addEventListener("pointerup", alSoltar);
    window.addEventListener("pointercancel", alSoltar);

    return () => {
      window.removeEventListener("pointermove", alMover);
      window.removeEventListener("pointerup", alSoltar);
      window.removeEventListener("pointercancel", alSoltar);
      cancelAnimationFrame(frameRef.current);
      window.clearTimeout(temporizadorRef.current);
      document.body.style.removeProperty("user-select");
    };
  }, [contenedorRef]);

  const iniciar = useCallback((evento, ticket) => {
    if (!habilitadoRef.current) return;
    if (evento.pointerType === "mouse" && evento.button !== 0) return;

    const rect = evento.currentTarget.getBoundingClientRect();

    candidatoRef.current = {
      ticket,
      rect,
      columnaOrigen:
        evento.currentTarget.closest("[data-columna-id]")?.getAttribute("data-columna-id") ?? null,
      offsetX: evento.clientX - rect.left,
      offsetY: evento.clientY - rect.top,
      x: evento.clientX,
      y: evento.clientY,
    };

    ultimoPuntoRef.current = { x: evento.clientX, y: evento.clientY };
  }, []);

  return { iniciar, arrastre, columnaDestino, indiceDestino, overlayRef };
}
