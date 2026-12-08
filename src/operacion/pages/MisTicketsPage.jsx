import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Chip, MenuItem, TextField, Tooltip, Typography } from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";

import { listarEstados, listarPrioridades, listarTickets } from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import {
  Aviso,
  DataTable,
  PageHeader,
  PaginationBar,
  Panel,
  PriorityBars,
  SearchField,
  StatusPill,
  UserChip,
  fechaCorta,
} from "../ui/kit";
import TicketFormDialog from "../components/TicketFormDialog";

const POR_PAGINA = 25;

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const cargarListado = async (verOcultos = false) => {
  const [tickets, estados, prioridades] = await Promise.all([
    listarTickets(verOcultos ? { ocultos: 1 } : undefined),
    listarEstados().catch(() => []),
    listarPrioridades().catch(() => []),
  ]);

  return { tickets, estados, prioridades };
};

/** Listado completo de tickets con filtros en cliente (la API no filtra). */
export default function MisTicketsPage() {
  const navigate = useNavigate();
  const [verOcultos, setVerOcultos] = useState(false);
  const { datos, cargando, error, recargar } = useAsyncData(() => cargarListado(verOcultos), [verOcultos]);
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [ocultarSinAsignar, setOcultarSinAsignar] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [nuevoAbierto, setNuevoAbierto] = useState(false);

  const tickets = useMemo(() => datos?.tickets ?? [], [datos]);
  const sinAsignar = useMemo(
    () => tickets.filter((ticket) => ticket.responsableId == null).length,
    [tickets],
  );
  const estados = datos?.estados ?? [];
  const prioridades = datos?.prioridades ?? [];

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    return tickets
      .filter((ticket) => {
        if (estado && String(ticket.estadoId) !== String(estado)) return false;
        if (prioridad && String(ticket.prioridadId) !== String(prioridad)) return false;
        if (ocultarSinAsignar && ticket.responsableId == null) return false;
        if (terminos.length === 0) return true;

        const indice = normalizar(
          [ticket.folio, ticket.titulo, ticket.cliente, ticket.responsable?.nombre, ticket.sistema]
            .filter(Boolean)
            .join(" "),
        );

        return terminos.every((termino) => indice.includes(termino));
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [tickets, busqueda, estado, prioridad, ocultarSinAsignar]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const hayFiltros = Boolean(busqueda || estado || prioridad || ocultarSinAsignar);

  const limpiar = () => {
    setBusqueda("");
    setEstado("");
    setPrioridad("");
    setOcultarSinAsignar(false);
    setPagina(1);
  };

  const columnas = [
    {
      clave: "folio",
      etiqueta: "Folio",
      ancho: 108,
      render: (ticket) => (
        <Typography sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
          {ticket.folio}
        </Typography>
      ),
    },
    {
      clave: "titulo",
      etiqueta: "Ticket",
      render: (ticket) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: "0.8125rem",
              fontWeight: 500,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {ticket.titulo}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {[ticket.cliente, ticket.sistema].filter(Boolean).join(" · ") || "Sin cliente"}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 150,
      render: (ticket) => <StatusPill nombre={ticket.estado} color={ticket.estadoColor} compacto />,
    },
    {
      clave: "prioridad",
      etiqueta: "Prioridad",
      ancho: 130,
      render: (ticket) => <PriorityBars nombre={ticket.prioridad} mostrarTexto />,
    },
    {
      clave: "responsable",
      etiqueta: "Responsable",
      ancho: 170,
      render: (ticket) => <UserChip persona={ticket.responsable} />,
    },
    {
      clave: "vence",
      etiqueta: "Vence",
      ancho: 92,
      render: (ticket) => (
        <Typography
          variant="caption"
          sx={(theme) => ({
            color:
              ticket.venceEstado === "overdue" ? theme.palette.priority.urgente.main : theme.palette.text.secondary,
          })}
        >
          {fechaCorta(ticket.vence)}
        </Typography>
      ),
    },
    {
      clave: "abrir",
      etiqueta: "",
      ancho: 34,
      alinear: "right",
      render: () => <ChevronRightRoundedIcon sx={{ fontSize: 17, color: "text.disabled" }} />,
    },
  ];

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Mis tickets"
        descripcion={`${filtrados.length} de ${tickets.length} tickets visibles para tu rol`}
      >
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={() => setNuevoAbierto(true)}
        >
          Nuevo ticket
        </Button>
      </PageHeader>

      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center", mb: 1.5 }}>
        <SearchField valor={busqueda} onChange={(valor) => { setBusqueda(valor); setPagina(1); }} placeholder="Buscar folio, cliente o responsable" ancho={280} />

        <TextField
          select
          size="small"
          label="Estado"
          value={estado}
          onChange={(evento) => { setEstado(evento.target.value); setPagina(1); }}
          sx={{ width: 150 }}
        >
          <MenuItem value="">Todos</MenuItem>
          {estados.map((opcion) => (
            <MenuItem key={opcion.id} value={opcion.id}>
              {opcion.nombre}
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Prioridad"
          value={prioridad}
          onChange={(evento) => { setPrioridad(evento.target.value); setPagina(1); }}
          sx={{ width: 150 }}
        >
          <MenuItem value="">Todas</MenuItem>
          {prioridades.map((opcion) => (
            <MenuItem key={opcion.id} value={opcion.id}>
              {opcion.nombre}
            </MenuItem>
          ))}
        </TextField>

        <Chip
          size="small"
          label={verOcultos ? "Viendo ocultos" : "Ver ocultos"}
          color={verOcultos ? "primary" : "default"}
          variant={verOcultos ? "filled" : "outlined"}
          onClick={() => { setVerOcultos((previo) => !previo); setPagina(1); }}
        />

        {sinAsignar > 0 && (
          <Tooltip
            title={
              ocultarSinAsignar
                ? "Mostrar los tickets sin responsable"
                : "Ocultar los tickets sin responsable"
            }
          >
            <Chip
              size="small"
              clickable
              label={
                ocultarSinAsignar
                  ? `Sin asignar ocultos (${sinAsignar})`
                  : `Sin asignar · ${sinAsignar}`
              }
              onClick={() => setOcultarSinAsignar((previo) => !previo)}
              variant={ocultarSinAsignar ? "filled" : "outlined"}
              sx={
                ocultarSinAsignar
                  ? (theme) => ({
                      backgroundColor: theme.palette.action.selected,
                      color: theme.palette.primary.main,
                    })
                  : undefined
              }
            />
          </Tooltip>
        )}

        {hayFiltros && (
          <Button size="small" variant="text" onClick={limpiar}>
            Limpiar filtros
          </Button>
        )}
      </Box>

      {error && <Panel sx={{ mb: 1.5, p: 1.5 }}><Aviso>{error}</Aviso></Panel>}

      <Panel sinPadding>
        <DataTable
          columnas={columnas}
          filas={visibles}
          cargando={cargando}
          onRowClick={(ticket) => navigate(`/tickets/${ticket.id}`)}
          vacio={hayFiltros ? "Ningún ticket coincide con los filtros" : "Todavía no hay tickets"}
          descripcionVacio={
            hayFiltros ? "Ajusta la búsqueda o limpia los filtros." : "Crea el primer ticket para iniciar el flujo."
          }
          footer={
            !cargando && filtrados.length > 0 ? (
              <PaginationBar
                pagina={paginaActual}
                porPagina={POR_PAGINA}
                total={filtrados.length}
                onCambiar={setPagina}
              />
            ) : null
          }
        />
      </Panel>

      <TicketFormDialog
        abierto={nuevoAbierto}
        onCerrar={() => setNuevoAbierto(false)}
        onCreado={() => {
          setNuevoAbierto(false);
          recargar();
        }}
      />
    </Box>
  );
}
