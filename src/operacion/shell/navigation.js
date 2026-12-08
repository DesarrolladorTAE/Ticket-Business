import ViewKanbanRoundedIcon from "@mui/icons-material/ViewKanbanRounded";
import ConfirmationNumberRoundedIcon from "@mui/icons-material/ConfirmationNumberRounded";
import QueryStatsRoundedIcon from "@mui/icons-material/QueryStatsRounded";
import GroupsRoundedIcon from "@mui/icons-material/GroupsRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import Diversity3RoundedIcon from "@mui/icons-material/Diversity3Rounded";
import LocalOfferRoundedIcon from "@mui/icons-material/LocalOfferRounded";
import AppsRoundedIcon from "@mui/icons-material/AppsRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import AccountCircleRoundedIcon from "@mui/icons-material/AccountCircleRounded";

/**
 * Navegación operativa. Las rutas son las definidas por el proyecto: no hay
 * prefijos nuevos, de modo que cualquier enlace existente sigue funcionando.
 */
export const GRUPOS_NAVEGACION = [
  {
    etiqueta: "Operación",
    items: [
      {
        id: "tablero",
        etiqueta: "Tablero",
        ruta: "/paneladministrador",
        Icono: ViewKanbanRoundedIcon,
        roles: ["admin", "supervisor", "agent"],
      },
      {
        id: "mis-tickets",
        etiqueta: "Mis tickets",
        ruta: "/mis-tickets",
        Icono: ConfirmationNumberRoundedIcon,
        roles: ["admin", "supervisor", "agent", "client"],
      },
      {
        id: "metricas",
        etiqueta: "Métricas generales",
        ruta: "/metricas-generales",
        Icono: QueryStatsRoundedIcon,
        roles: ["admin", "supervisor", "agent", "client"],
      },
    ],
  },
  {
    etiqueta: "Gestión",
    items: [
      {
        id: "clientes",
        etiqueta: "Clientes",
        ruta: "/clientes",
        Icono: GroupsRoundedIcon,
        roles: ["admin", "supervisor", "agent"],
      },
      {
        id: "agentes",
        etiqueta: "Agentes",
        ruta: "/agentes",
        Icono: BadgeRoundedIcon,
        roles: ["admin", "supervisor"],
      },
      {
        id: "grupos-soporte",
        etiqueta: "Grupos de soporte",
        ruta: "/grupos-soporte",
        Icono: Diversity3RoundedIcon,
        roles: ["admin", "supervisor"],
      },
    ],
  },
  {
    etiqueta: "Configuración",
    items: [
      {
        id: "etiquetas",
        etiqueta: "Etiquetas",
        ruta: "/etiquetas",
        Icono: LocalOfferRoundedIcon,
        roles: ["admin", "supervisor"],
      },
      {
        id: "sistemas",
        etiqueta: "Categorías",
        ruta: "/sistemas",
        Icono: AppsRoundedIcon,
        roles: ["admin", "supervisor"],
      },
      {
        id: "secciones",
        etiqueta: "Secciones",
        ruta: "/secciones",
        Icono: CategoryRoundedIcon,
        roles: ["admin", "supervisor"],
      },
      {
        id: "mi-empresa",
        etiqueta: "Mi empresa",
        ruta: "/mi-empresa",
        Icono: BusinessRoundedIcon,
        roles: ["admin"],
      },
      {
        id: "api-externa",
        etiqueta: "API externa",
        ruta: "/external-api",
        Icono: HubRoundedIcon,
        roles: ["admin", "supervisor", "agent"],
      },
    ],
  },
];

export const ITEMS = GRUPOS_NAVEGACION.flatMap((grupo) => grupo.items);

export const PERFIL_ITEM = {
  id: "mi-perfil",
  etiqueta: "Mi perfil",
  ruta: "/mi-perfil",
  Icono: AccountCircleRoundedIcon,
  roles: ["admin", "supervisor", "agent"],
};

export const puedeVer = (item, { rol, roles = [] }) => {
  if (!item?.roles?.length) return true;

  return item.roles.includes(rol) || item.roles.some((valor) => roles.includes(valor));
};
