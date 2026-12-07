import { useMemo, useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";

import {
  actualizarCliente,
  cambiarEstadoCliente,
  crearCliente,
  eliminarCliente,
  listarClientes,
} from "../services/api";
import { mensajeError, useAsyncData } from "../hooks/useAsyncData";
import {
  Aviso,
  ConfirmDialog,
  DataTable,
  FormDialog,
  PageHeader,
  PaginationBar,
  Panel,
  SearchField,
  StatCard,
  StatusPill,
  UserChip,
} from "../ui/kit";

const POR_PAGINA = 20;

const FORMULARIO_VACIO = {
  email: "",
  name: "",
  apellido_paterno: "",
  apellido_materno: "",
  telefono: "",
};

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const cifra = (valor) => (typeof valor === "number" ? valor.toLocaleString("es-MX") : "—");

/** Cuentas cliente: alta rápida por correo, edición de datos y estado. */
export default function ClientesPage() {
  const theme = useTheme();
  const { datos, cargando, error, recargar } = useAsyncData(listarClientes, []);

  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const [menu, setMenu] = useState(null);
  const [dialogo, setDialogo] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);

  const [porEliminar, setPorEliminar] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  const filas = useMemo(() => datos?.filas ?? [], [datos]);
  const resumen = datos?.resumen ?? {};

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    if (terminos.length === 0) return filas;

    return filas.filter((fila) => {
      const indice = normalizar([fila.nombre, fila.email, fila.telefono].filter(Boolean).join(" "));

      return terminos.every((termino) => indice.includes(termino));
    });
  }, [filas, busqueda]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const colorEstado = (activo) =>
    activo ? theme.palette.soft.teal.fg : theme.palette.priority.baja.main;

  const abrirAlta = () => {
    setFormulario(FORMULARIO_VACIO);
    setErrorFormulario(null);
    setDialogo({ modo: "alta" });
  };

  const abrirEdicion = (fila) => {
    setFormulario({
      email: fila.email ?? "",
      name: fila.nombre ?? "",
      apellido_paterno: "",
      apellido_materno: "",
      telefono: fila.telefono ?? "",
    });
    setErrorFormulario(null);
    setDialogo({ modo: "edicion", fila });
  };

  const cerrarDialogo = () => {
    if (guardando) return;

    setDialogo(null);
    setFormulario(FORMULARIO_VACIO);
    setErrorFormulario(null);
  };

  const actualizar = (campo) => (evento) =>
    setFormulario((previo) => ({ ...previo, [campo]: evento.target.value }));

  const guardar = async () => {
    const esAlta = dialogo?.modo === "alta";
    const email = formulario.email.trim();

    if (esAlta && !email) {
      setErrorFormulario("El correo es obligatorio para registrar al cliente.");
      return;
    }
    if (esAlta && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorFormulario("Escribe un correo válido.");
      return;
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      if (esAlta) {
        const payload = { email };

        if (formulario.name.trim()) payload.name = formulario.name.trim();
        if (formulario.apellido_paterno.trim()) payload.apellido_paterno = formulario.apellido_paterno.trim();
        if (formulario.apellido_materno.trim()) payload.apellido_materno = formulario.apellido_materno.trim();
        if (formulario.telefono.trim()) payload.telefono = formulario.telefono.trim();

        await crearCliente(payload);
      } else {
        const payload = {};

        if (formulario.name.trim()) payload.name = formulario.name.trim();
        if (formulario.apellido_paterno.trim()) payload.apellido_paterno = formulario.apellido_paterno.trim();
        if (formulario.apellido_materno.trim()) payload.apellido_materno = formulario.apellido_materno.trim();
        payload.telefono = formulario.telefono.trim();

        await actualizarCliente(dialogo.fila.id, payload);
      }

      setDialogo(null);
      setFormulario(FORMULARIO_VACIO);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible guardar el cliente."));
    } finally {
      setGuardando(false);
    }
  };

  const alternarEstado = async (fila) => {
    setMenu(null);
    setProcesando(true);
    setErrorAccion(null);

    try {
      await cambiarEstadoCliente(fila.id, fila.activo ? 0 : 1);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible cambiar el estado del cliente."));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setProcesando(true);
    setErrorAccion(null);

    try {
      await eliminarCliente(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar el cliente."));
    } finally {
      setProcesando(false);
    }
  };

  const columnas = [
    {
      clave: "cliente",
      etiqueta: "Cliente",
      render: (fila) => (
        <Box sx={{ minWidth: 0 }}>
          <UserChip persona={fila} />
          <Typography
            variant="caption"
            sx={{
              color: "text.secondary",
              display: "block",
              ml: 3.875,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {fila.email ?? "Sin correo"}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "telefono",
      etiqueta: "Teléfono",
      ancho: 140,
      render: (fila) => (
        <Typography sx={{ ...theme.typography.mono, fontSize: "0.8125rem", color: "text.secondary" }}>
          {fila.telefono ?? "—"}
        </Typography>
      ),
    },
    {
      clave: "tickets",
      etiqueta: "Tickets",
      ancho: 130,
      render: (fila) => (
        <Box>
          <Typography sx={{ ...theme.typography.mono, fontSize: "0.8125rem" }}>
            {cifra(fila.tickets)}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>
            {cifra(fila.abiertos)} {fila.abiertos === 1 ? "abierto" : "abiertos"}
          </Typography>
        </Box>
      ),
    },
    {
      clave: "estado",
      etiqueta: "Estado",
      ancho: 118,
      render: (fila) => (
        <StatusPill
          nombre={fila.activo ? "Activo" : "Inactivo"}
          color={colorEstado(fila.activo)}
          compacto
        />
      ),
    },
    {
      clave: "acciones",
      etiqueta: "",
      ancho: 60,
      alinear: "right",
      render: (fila) => (
        <IconButton
          size="small"
          aria-label={`Acciones de ${fila.nombre ?? "cliente"}`}
          onClick={(evento) => setMenu({ ancla: evento.currentTarget, fila })}
        >
          <MoreVertRoundedIcon sx={{ fontSize: 17 }} />
        </IconButton>
      ),
    },
  ];

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Clientes"
        descripcion="Cuentas registradas y su actividad de soporte"
      >
        <Button variant="contained" startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />} onClick={abrirAlta}>
          Nuevo cliente
        </Button>
      </PageHeader>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(5, minmax(0, 1fr))" },
          gap: 1.5,
          mb: 2,
        }}
      >
        <StatCard etiqueta="Total" valor={cifra(resumen.total_clients)} tono="media" />
        <StatCard etiqueta="Activos" valor={cifra(resumen.active_clients)} tono="baja" />
        <StatCard etiqueta="Inactivos" valor={cifra(resumen.inactive_clients)} tono="alta" />
        <StatCard etiqueta="Con tickets" valor={cifra(resumen.clients_with_tickets)} tono="baja" />
        <StatCard
          etiqueta="Tickets abiertos"
          valor={cifra(resumen.total_open_tickets)}
          tono="urgente"
        />
      </Box>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar por nombre o correo"
          ancho={280}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtrados.length} de {filas.length} clientes
        </Typography>
      </Box>

      {error && (
        <Panel sx={{ mb: 1.5, p: 1.5 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      {errorAccion && (
        <Panel sx={{ mb: 1.5, p: 1.5 }}>
          <Aviso>{errorAccion}</Aviso>
        </Panel>
      )}

      <Panel sinPadding>
        <DataTable
          columnas={columnas}
          filas={visibles}
          cargando={cargando}
          vacio={busqueda ? "Ningún cliente coincide con la búsqueda" : "Todavía no hay clientes"}
          descripcionVacio={
            busqueda
              ? "Ajusta la búsqueda o límpiala para ver todos los registros."
              : "Registra el primer cliente para asociarle tickets."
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

      <Menu
        anchorEl={menu?.ancla ?? null}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{ paper: { sx: { minWidth: 168 } } }}
      >
        <MenuItem
          disabled={procesando}
          onClick={() => {
            const fila = menu?.fila;
            setMenu(null);
            if (fila) abrirEdicion(fila);
          }}
        >
          Editar
        </MenuItem>
        <MenuItem disabled={procesando} onClick={() => menu?.fila && alternarEstado(menu.fila)}>
          {menu?.fila?.activo ? "Desactivar" : "Activar"}
        </MenuItem>
        <MenuItem
          disabled={procesando}
          onClick={() => {
            const fila = menu?.fila;
            setMenu(null);
            setErrorAccion(null);
            setPorEliminar(fila ?? null);
          }}
          sx={{ color: theme.palette.priority.urgente.main }}
        >
          Eliminar
        </MenuItem>
      </Menu>

      <FormDialog
        abierto={Boolean(dialogo)}
        titulo={dialogo?.modo === "edicion" ? "Editar cliente" : "Nuevo cliente"}
        descripcion={
          dialogo?.modo === "edicion"
            ? "Actualiza los datos de contacto de la cuenta."
            : "El correo identifica la cuenta; si ya existe, la API la vincula."
        }
        onCerrar={cerrarDialogo}
        onGuardar={guardar}
        guardando={guardando}
        textoGuardar={dialogo?.modo === "edicion" ? "Guardar cambios" : "Registrar cliente"}
        ancho={480}
      >
        <TextField
          label={dialogo?.modo === "edicion" ? "Correo (no editable)" : "Correo"}
          size="small"
          type="email"
          autoFocus={dialogo?.modo === "alta"}
          value={formulario.email}
          onChange={actualizar("email")}
          disabled={dialogo?.modo === "edicion"}
        />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.75 }}>
          <TextField
            label="Nombre"
            size="small"
            value={formulario.name}
            onChange={actualizar("name")}
            sx={{ gridColumn: { sm: "1 / -1" } }}
          />
          <TextField
            label="Apellido paterno"
            size="small"
            value={formulario.apellido_paterno}
            onChange={actualizar("apellido_paterno")}
          />
          <TextField
            label="Apellido materno"
            size="small"
            value={formulario.apellido_materno}
            onChange={actualizar("apellido_materno")}
          />
          <TextField
            label="Teléfono"
            size="small"
            value={formulario.telefono}
            onChange={actualizar("telefono")}
            sx={{ gridColumn: { sm: "1 / -1" } }}
            slotProps={{ htmlInput: { maxLength: 20 } }}
          />
        </Box>

        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {dialogo?.modo === "edicion"
            ? "El correo no se modifica desde esta pantalla."
            : "Si la persona ya tiene cuenta, registra solo el correo con su nombre y apellidos; la API vincula el registro existente. Si el backend requiere más datos, verás aquí su mensaje."}
        </Typography>

        {errorFormulario && <Aviso>{errorFormulario}</Aviso>}
      </FormDialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar cliente"
        mensaje={
          porEliminar
            ? `Se eliminará la cuenta de ${porEliminar.nombre ?? "este cliente"}. Esta acción no se puede deshacer.`
            : ""
        }
        onCerrar={() => setPorEliminar(null)}
        onConfirmar={confirmarEliminar}
        guardando={procesando}
        textoConfirmar="Eliminar"
        peligro
      />
    </Box>
  );
}
