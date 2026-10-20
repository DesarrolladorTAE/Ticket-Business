import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const origin = "https://thebusinessticket.com";
const pages = {
  "/": ["Gestión de tickets y soporte", "Organiza solicitudes de soporte, asigna responsables y da seguimiento a tus tickets con The Business Ticket."],
  "/beneficios": ["Beneficios del sistema de tickets", "Conoce cómo The Business Ticket ayuda a organizar el soporte, centralizar solicitudes y dar seguimiento al trabajo de tu equipo."],
  "/como-funciona": ["Cómo funciona", "Descubre cómo registrar solicitudes, organizar tickets y coordinar la atención de soporte con The Business Ticket."],
  "/login": ["Iniciar sesión", "Accede a The Business Ticket para consultar tus tickets y gestionar solicitudes de soporte."],
  "/registro": ["Crear una cuenta", "Regístrate en The Business Ticket para comenzar a organizar tus solicitudes de soporte."],
};

export default function PageMetadata() {
  const { pathname } = useLocation();

  useEffect(() => {
    const page = pages[pathname];
    const title = page ? `The Business Ticket | ${page[0]}` : "The Business Ticket";
    const description = page?.[1] || "Accede a tu espacio de soporte en The Business Ticket.";
    document.title = title;

    const setMeta = (attribute, key, content) => {
      let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    setMeta("name", "description", description);
    setMeta("name", "robots", page ? "index, follow" : "noindex, nofollow");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (page) {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = `${origin}${pathname}`;
      setMeta("property", "og:url", `${origin}${pathname}`);
    } else {
      canonical?.remove();
      document.head.querySelector('meta[property="og:url"]')?.remove();
    }
  }, [pathname]);

  return null;
}
