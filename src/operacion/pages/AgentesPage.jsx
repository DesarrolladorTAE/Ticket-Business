import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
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
  actualizarAgente,
  cambiarEstadoAgente,
  cambiarRolAgente,
  crearAgente,
  eliminarAgente,
  listarAgentes,
} from "../services/api";
import { ROLES } from "../services/adapters";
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

const TONO_ROL = { admin: "violet", supervisor: "sky", agent: "teal" };

const FORMULARIO_VACIO = {
  name: "",
  apellido_paterno: "",
  apellido_materno: "",
  telefono: "",
  email: "",
  password: "",
};

const normalizar = (valor) =>
  String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const cifra = (valor) => (typeof valor === "number" ? valor.toLocaleString("es-MX") : "—");

const leerCifra = (resumen, claves) => {
  for (const clave of claves) {
    const valor = resumen?.[clave];

    if (typeof valor === "number") return valor;
  }

  return null;
};

/** Equipo de soporte: altas, roles, estado y carga de trabajo. */
export default function AgentesPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { datos, cargando, error, recargar } = useAsyncData(listarAgentes, []);

  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const [menu, setMenu] = useState(null);
  const [dialogo, setDialogo] = useState(null);
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [cuentaExistente, setCuentaExistente] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [errorFormulario, setErrorFormulario] = useState(null);

  const [rolDialogo, setRolDialogo] = useState(null);
  const [rolSeleccionado, setRolSeleccionado] = useState("agent");
  const [errorRol, setErrorRol] = useState(null);

  const [porEliminar, setPorEliminar] = useState(null);
  const [procesando, setProcesando] = useState(false);
  const [errorAccion, setErrorAccion] = useState(null);

  const filas = useMemo(() => datos?.filas ?? [], [datos]);
  const resumen = useMemo(() => datos?.resumen ?? datos?.summary ?? {}, [datos]);
  const permisos = datos?.permisos ?? null;
  const puedeCambiarRoles = permisos?.can_change_roles !== false;

  const tarjetas = useMemo(
    () =>
      [
        { etiqueta: "Agentes", valor: leerCifra(resumen, ["total_agents", "agents_total", "total"]), tono: "media" },
        { etiqueta: "Activos", valor: leerCifra(resumen, ["active_agents", "agents_active"]), tono: "baja" },
        { etiqueta: "Inactivos", valor: leerCifra(resumen, ["inactive_agents", "agents_inactive"]), tono: "alta" },
        {
          etiqueta: "Sin tickets",
          valor: leerCifra(resumen, ["agents_without_tickets", "without_tickets", "agents_no_tickets"]),
          tono: "baja",
        },
      ].filter((tarjeta) => tarjeta.valor !== null),
    [resumen],
  );

  const filtrados = useMemo(() => {
    const terminos = normalizar(busqueda).split(/\s+/).filter(Boolean);

    if (terminos.length === 0) return filas;

    return filas.filter((fila) => {
      const indice = normalizar(
        [fila.nombre, fila.email, fila.telefono, ROLES[fila.rol]].filter(Boolean).join(" "),
      );

      return terminos.every((termino) => indice.includes(termino));
    });
  }, [filas, busqueda]);

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const colorRol = (rol) => theme.palette.soft[TONO_ROL[rol] ?? "slate"].fg;
  const colorEstado = (activo) =>
    activo ? theme.palette.soft.teal.fg : theme.palette.priority.baja.main;


  const abrirEdicion = (fila) => {
    setFormulario({
      name: fila.nombre ?? "",
      apellido_paterno: "",
      apellido_materno: "",
      telefono: fila.telefono ?? "",
      email: fila.email ?? "",
      password: "",
    });
    setCuentaExistente(false);
    setErrorFormulario(null);
    setDialogo({ modo: "edicion", fila });
  };

  const cerrarDialogo = () => {
    if (guardando) return;

    setDialogo(null);
    setFormulario(FORMULARIO_VACIO);
    setCuentaExistente(false);
    setErrorFormulario(null);
  };

  const actualizar = (campo) => (evento) =>
    setFormulario((previo) => ({ ...previo, [campo]: evento.target.value }));

  const guardar = async () => {
    const esEdicion = dialogo?.modo === "edicion";
    const email = formulario.email.trim();

    if (esEdicion) {
      setGuardando(true);
      setErrorFormulario(null);

      try {
        const payload = { telefono: formulario.telefono.trim() };

        if (formulario.name.trim()) payload.name = formulario.name.trim();
        if (formulario.apellido_paterno.trim()) payload.apellido_paterno = formulario.apellido_paterno.trim();
        if (formulario.apellido_materno.trim()) payload.apellido_materno = formulario.apellido_materno.trim();

        await actualizarAgente(dialogo.fila.id, payload);
        setDialogo(null);
        setFormulario(FORMULARIO_VACIO);
        recargar();
      } catch (fallo) {
        setErrorFormulario(mensajeError(fallo, "No fue posible actualizar al agente."));
      } finally {
        setGuardando(false);
      }

      return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorFormulario("Escribe un correo válido.");
      return;
    }

    if (!cuentaExistente) {
      if (!formulario.name.trim()) {
        setErrorFormulario("El nombre es obligatorio.");
        return;
      }
      if (!/^\d{10}$/.test(formulario.telefono.trim())) {
        setErrorFormulario("El teléfono debe tener 10 dígitos.");
        return;
      }
      if (formulario.password.length < 8) {
        setErrorFormulario("La contraseña necesita al menos 8 caracteres.");
        return;
      }
    }

    setGuardando(true);
    setErrorFormulario(null);

    try {
      const payload = cuentaExistente
        ? { email }
        : {
            name: formulario.name.trim(),
            apellido_paterno: formulario.apellido_paterno.trim(),
            apellido_materno: formulario.apellido_materno.trim(),
            telefono: formulario.telefono.trim(),
            email,
            password: formulario.password,
          };

      await crearAgente(payload);
      setDialogo(null);
      setFormulario(FORMULARIO_VACIO);
      setCuentaExistente(false);
      recargar();
    } catch (fallo) {
      setErrorFormulario(mensajeError(fallo, "No fue posible registrar al agente."));
    } finally {
      setGuardando(false);
    }
  };

  const abrirRol = (fila) => {
    setRolSeleccionado(ROLES[fila.rol] ? fila.rol : "agent");
    setErrorRol(null);
    setRolDialogo(fila);
  };

  const guardarRol = async () => {
    if (!rolDialogo) return;

    setGuardando(true);
    setErrorRol(null);

    try {
      await cambiarRolAgente(rolDialogo.id, rolSeleccionado);
      setRolDialogo(null);
      recargar();
    } catch (fallo) {
      setErrorRol(mensajeError(fallo, "No fue posible cambiar el rol."));
    } finally {
      setGuardando(false);
    }
  };

  const alternarEstado = async (fila) => {
    setMenu(null);
    setProcesando(true);
    setErrorAccion(null);

    try {
      await cambiarEstadoAgente(fila.id, fila.activo ? 0 : 1);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible cambiar el estado del agente."));
    } finally {
      setProcesando(false);
    }
  };

  const confirmarEliminar = async () => {
    if (!porEliminar) return;

    setProcesando(true);
    setErrorAccion(null);

    try {
      await eliminarAgente(porEliminar.id);
      setPorEliminar(null);
      recargar();
    } catch (fallo) {
      setErrorAccion(mensajeError(fallo, "No fue posible eliminar al agente."));
    } finally {
      setProcesando(false);
    }
  };

  const columnas = [
    {
      clave: "agente",
      etiqueta: "Agente",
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
      clave: "rol",
      etiqueta: "Rol",
      ancho: 132,
      render: (fila) => (
        <StatusPill nombre={ROLES[fila.rol] ?? "Sin rol"} color={colorRol(fila.rol)} compacto />
      ),
    },
    {
      clave: "grupos",
      etiqueta: "Grupos",
      ancho: 86,
      alinear: "center",
      render: (fila) => (
        <Typography sx={{ ...theme.typography.mono, fontSize: "0.8125rem", color: "text.secondary" }}>
          {fila.grupos?.length ?? 0}
        </Typography>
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
          aria-label={`Acciones de ${fila.nombre ?? "agente"}`}
          onClick={(evento) => setMenu({ ancla: evento.currentTarget, fila })}
        >
          <MoreVertRoundedIcon sx={{ fontSize: 17 }} />
        </IconButton>
      ),
    },
  ];

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader titulo="Agentes" descripcion="Equipo de soporte, roles y carga asignada">
        <Button
          variant="contained"
          startIcon={<AddRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={() => navigate("/agents/nuevo")}
        >
          Nuevo agente
        </Button>
      </PageHeader>

      {tarjetas.length > 0 && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: `repeat(${Math.min(tarjetas.length, 4)}, minmax(0, 1fr))`,
            },
            gap: 1.5,
            mb: 2,
          }}
        >
          {tarjetas.map((tarjeta) => (
            <StatCard
              key={tarjeta.etiqueta}
              etiqueta={tarjeta.etiqueta}
              valor={cifra(tarjeta.valor)}
              tono={tarjeta.tono}
            />
          ))}
        </Box>
      )}

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
        <SearchField
          valor={busqueda}
          onChange={(valor) => {
            setBusqueda(valor);
            setPagina(1);
          }}
          placeholder="Buscar por nombre, correo o rol"
          ancho={280}
        />
        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {filtrados.length} de {filas.length} agentes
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
          vacio={busqueda ? "Ningún agente coincide con la búsqueda" : "Todavía no hay agentes"}
          descripcionVacio={
            busqueda
              ? "Ajusta la búsqueda o límpiala para ver todo el equipo."
              : "Da de alta al primer agente para atender tickets."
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
        slotProps={{ paper: { sx: { minWidth: 180 } } }}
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
        {puedeCambiarRoles && (
          <MenuItem
            disabled={procesando}
            onClick={() => {
              const fila = menu?.fila;
              setMenu(null);
              if (fila) abrirRol(fila);
            }}
          >
            Cambiar rol
          </MenuItem>
        )}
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
        titulo={dialogo?.modo === "edicion" ? "Editar agente" : "Nuevo agente"}
        descripcion={
          dialogo?.modo === "edicion"
            ? "Actualiza los datos de contacto del agente."
            : "Registra una cuenta nueva o vincula una existente por correo."
        }
        onCerrar={cerrarDialogo}
        onGuardar={guardar}
        guardando={guardando}
        textoGuardar={dialogo?.modo === "edicion" ? "Guardar cambios" : "Registrar agente"}
        ancho={500}
      >
        {dialogo?.modo === "alta" && (
          <FormControlLabel
            control={
              <Checkbox
                size="small"
                checked={cuentaExistente}
                onChange={(evento) => setCuentaExistente(evento.target.checked)}
              />
            }
            label={<Typography variant="body2">Es una cuenta existente</Typography>}
          />
        )}

        <TextField
          label="Correo"
          size="small"
          type="email"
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
            disabled={cuentaExistente}
            sx={{ gridColumn: { sm: "1 / -1" } }}
          />
          <TextField
            label="Apellido paterno"
            size="small"
            value={formulario.apellido_paterno}
            onChange={actualizar("apellido_paterno")}
            disabled={cuentaExistente}
          />
          <TextField
            label="Apellido materno"
            size="small"
            value={formulario.apellido_materno}
            onChange={actualizar("apellido_materno")}
            disabled={cuentaExistente}
          />
          <TextField
            label="Teléfono"
            size="small"
            value={formulario.telefono}
            onChange={actualizar("telefono")}
            disabled={cuentaExistente}
            helperText="10 dígitos"
            slotProps={{ htmlInput: { maxLength: 10, inputMode: "numeric" } }}
            sx={{ gridColumn: { sm: "1 / -1" } }}
          />
          {dialogo?.modo === "alta" && !cuentaExistente && (
            <TextField
              label="Contraseña"
              size="small"
              type="password"
              value={formulario.password}
              onChange={actualizar("password")}
              helperText="Mínimo 8 caracteres"
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          )}
        </Box>

        {dialogo?.modo === "alta" && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {cuentaExistente
              ? "Se vinculará la cuenta existente con ese correo; no se crea un usuario nuevo."
              : "La cuenta se crea con rol de agente; el rol puede ajustarse después desde el listado."}
          </Typography>
        )}

        {errorFormulario && <Aviso>{errorFormulario}</Aviso>}
      </FormDialog>

      <FormDialog
        abierto={Boolean(rolDialogo)}
        titulo="Cambiar rol"
        descripcion={rolDialogo ? `Nuevo rol para ${rolDialogo.nombre ?? "el agente"}.` : undefined}
        onCerrar={() => {
          if (!guardando) setRolDialogo(null);
        }}
        onGuardar={guardarRol}
        guardando={guardando}
        textoGuardar="Guardar rol"
        ancho={420}
      >
        <TextField
          select
          label="Rol"
          size="small"
          value={rolSeleccionado}
          onChange={(evento) => setRolSeleccionado(evento.target.value)}
        >
          <MenuItem value="admin">Administrador</MenuItem>
          <MenuItem value="supervisor">Supervisor</MenuItem>
          <MenuItem value="agent">Agente</MenuItem>
        </TextField>

        {errorRol && <Aviso>{errorRol}</Aviso>}
      </FormDialog>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="Eliminar agente"
        mensaje={
          porEliminar
            ? `Se eliminará la cuenta de ${porEliminar.nombre ?? "este agente"}. Esta acción no se puede deshacer.`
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
