import { useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  FormControlLabel,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

import {
  actualizarAvatar,
  actualizarContrasena,
  actualizarPerfil,
  actualizarPreferenciaMensaje,
  obtenerPerfil,
} from "../services/api";
import { iniciales, nombreCompleto, rolVisible } from "../services/adapters";
import { useAsyncData } from "../hooks/useAsyncData";
import { useAuth } from "../../auth/context/AuthContext";
import { Aviso, Campo, LoadingBlock, PageHeader, Panel, StatusPill } from "../ui/kit";

const mensajeDeError = (error) => {
  const errores = error?.response?.data?.errors;

  if (errores && typeof errores === "object") {
    const primero = Object.values(errores).flat()[0];

    if (primero) return String(primero);
  }

  return error?.response?.data?.message ?? error?.message ?? "No fue posible completar la operación.";
};

const contactoDesde = (perfil) => ({
  name: perfil?.name ?? "",
  apellido_paterno: perfil?.apellido_paterno ?? "",
  apellido_materno: perfil?.apellido_materno ?? "",
  email: perfil?.email ?? "",
  telefono: perfil?.telefono ?? "",
});

function BloqueAvatar({ perfil, onRecargar }) {
  const [archivo, setArchivo] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);
  const entradaRef = useRef(null);

  const nombre = nombreCompleto(perfil) ?? "Usuario";

  const seleccionar = (evento) => {
    const elegido = evento.target.files?.[0] ?? null;

    setError(null);
    setExito(null);

    if (!elegido) {
      setArchivo(null);
      return;
    }

    if (!String(elegido.type).startsWith("image/")) {
      setArchivo(null);
      setError("El archivo debe ser una imagen.");
      return;
    }

    if (elegido.size > 5 * 1024 * 1024) {
      setArchivo(null);
      setError("La imagen no debe superar los 5 MB.");
      return;
    }

    setArchivo(elegido);
  };

  const subir = async () => {
    if (!archivo) return;

    setGuardando(true);
    setError(null);
    setExito(null);

    try {
      await actualizarAvatar(archivo);
      setArchivo(null);

      if (entradaRef.current) entradaRef.current.value = "";

      setExito("La foto de perfil se actualizó correctamente.");
      onRecargar?.();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start", flexWrap: "wrap" }}>
      <Avatar
        src={perfil?.avatar_url || undefined}
        alt={nombre}
        sx={(theme) => ({
          width: 64,
          height: 64,
          backgroundColor: theme.palette.soft.indigo.bg,
          color: theme.palette.soft.indigo.fg,
          fontSize: "1.125rem",
          fontWeight: 600,
        })}
      >
        {iniciales(perfil?.name, perfil?.apellido_paterno)}
      </Avatar>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
          <Button component="label" variant="outlined" size="small" disabled={guardando}>
            Seleccionar imagen
            <input
              ref={entradaRef}
              hidden
              type="file"
              accept="image/*"
              onChange={seleccionar}
            />
          </Button>

          <Button
            variant="contained"
            size="small"
            onClick={subir}
            disabled={!archivo || guardando}
          >
            {guardando ? "Guardando…" : "Actualizar foto"}
          </Button>
        </Box>

        <Typography variant="caption" sx={{ color: "text.secondary" }}>
          {archivo ? archivo.name : "Formatos de imagen de hasta 5 MB."}
        </Typography>

        {error && <Aviso>{error}</Aviso>}
        {exito && <Aviso tono="baja">{exito}</Aviso>}
      </Box>
    </Box>
  );
}

function PanelContacto({ perfil, onGuardado }) {
  const { refreshUser } = useAuth();
  const [formulario, setFormulario] = useState(() => contactoDesde(perfil));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const cambiar = (evento) => {
    const { name, value } = evento.target;

    setFormulario((previo) => ({ ...previo, [name]: value }));
    setError(null);
    setExito(null);
  };

  const guardar = async (evento) => {
    evento.preventDefault();

    if (!formulario.name.trim()) {
      setError("El nombre es obligatorio.");
      return;
    }

    if (!formulario.email.trim()) {
      setError("El correo electrónico es obligatorio.");
      return;
    }

    setGuardando(true);
    setError(null);
    setExito(null);

    try {
      await actualizarPerfil({
        name: formulario.name.trim(),
        apellido_paterno: formulario.apellido_paterno.trim() || null,
        apellido_materno: formulario.apellido_materno.trim() || null,
        email: formulario.email.trim(),
        telefono: formulario.telefono.trim() || null,
      });

      setExito("Tus datos de contacto se guardaron correctamente.");
      onGuardado?.();

      try {
        await refreshUser?.();
      } catch {
        // La sesión se refrescará en la siguiente navegación.
      }
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Panel>
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Datos de contacto
      </Typography>
      <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 2 }}>
        Nombre, apellidos, correo y teléfono de tu cuenta.
      </Typography>

      <Box
        component="form"
        onSubmit={guardar}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          label="Nombre"
          name="name"
          size="small"
          required
          value={formulario.name}
          onChange={cambiar}
          disabled={guardando}
          slotProps={{ htmlInput: { maxLength: 100 } }}
        />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
          <TextField
            label="Apellido paterno"
            name="apellido_paterno"
            size="small"
            value={formulario.apellido_paterno}
            onChange={cambiar}
            disabled={guardando}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
          <TextField
            label="Apellido materno"
            name="apellido_materno"
            size="small"
            value={formulario.apellido_materno}
            onChange={cambiar}
            disabled={guardando}
            slotProps={{ htmlInput: { maxLength: 100 } }}
          />
        </Box>

        <TextField
          label="Correo electrónico"
          name="email"
          type="email"
          size="small"
          required
          value={formulario.email}
          onChange={cambiar}
          disabled={guardando}
          autoComplete="email"
        />

        <TextField
          label="Teléfono"
          name="telefono"
          size="small"
          value={formulario.telefono}
          onChange={cambiar}
          disabled={guardando}
          slotProps={{ htmlInput: { maxLength: 30, inputMode: "tel" } }}
        />

        {error && <Aviso>{error}</Aviso>}
        {exito && <Aviso tono="baja">{exito}</Aviso>}

        <Box>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : "Guardar cambios"}
          </Button>
        </Box>
      </Box>
    </Panel>
  );
}

function PanelSeguridad() {
  const [formulario, setFormulario] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const cambiar = (evento) => {
    const { name, value } = evento.target;

    setFormulario((previo) => ({ ...previo, [name]: value }));
    setError(null);
    setExito(null);
  };

  const guardar = async (evento) => {
    evento.preventDefault();

    if (
      !formulario.current_password ||
      !formulario.password ||
      !formulario.password_confirmation
    ) {
      setError("Completa todos los campos.");
      return;
    }

    if (formulario.password.length < 8) {
      setError("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (formulario.password !== formulario.password_confirmation) {
      setError("La confirmación no coincide con la nueva contraseña.");
      return;
    }

    setGuardando(true);
    setError(null);
    setExito(null);

    try {
      await actualizarContrasena({
        current_password: formulario.current_password,
        password: formulario.password,
        password_confirmation: formulario.password_confirmation,
      });

      setFormulario({ current_password: "", password: "", password_confirmation: "" });
      setExito("La contraseña se actualizó correctamente.");
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Panel>
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Seguridad
      </Typography>
      <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 2 }}>
        Confirma tu contraseña actual para establecer una nueva.
      </Typography>

      <Box
        component="form"
        onSubmit={guardar}
        sx={{ display: "flex", flexDirection: "column", gap: 2 }}
      >
        <TextField
          label="Contraseña actual"
          name="current_password"
          type="password"
          size="small"
          required
          autoComplete="current-password"
          value={formulario.current_password}
          onChange={cambiar}
          disabled={guardando}
        />

        <TextField
          label="Nueva contraseña"
          name="password"
          type="password"
          size="small"
          required
          autoComplete="new-password"
          value={formulario.password}
          onChange={cambiar}
          disabled={guardando}
          helperText="Mínimo 8 caracteres."
        />

        <TextField
          label="Confirmar nueva contraseña"
          name="password_confirmation"
          type="password"
          size="small"
          required
          autoComplete="new-password"
          value={formulario.password_confirmation}
          onChange={cambiar}
          disabled={guardando}
        />

        {error && <Aviso>{error}</Aviso>}
        {exito && <Aviso tono="baja">{exito}</Aviso>}

        <Box>
          <Button type="submit" variant="contained" disabled={guardando}>
            {guardando ? "Guardando…" : "Actualizar contraseña"}
          </Button>
        </Box>
      </Box>
    </Panel>
  );
}

function PanelPreferencias({ perfil, onGuardado }) {
  const [activo, setActivo] = useState(Boolean(perfil?.default_internal_note));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const cambiar = async (evento) => {
    const siguiente = evento.target.checked;

    setActivo(siguiente);
    setGuardando(true);
    setError(null);
    setExito(null);

    try {
      await actualizarPreferenciaMensaje(siguiente);
      setExito("La preferencia se guardó correctamente.");
      onGuardado?.();
    } catch (fallo) {
      setActivo(!siguiente);
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Panel>
      <Typography variant="h5" sx={{ mb: 0.5 }}>
        Preferencias
      </Typography>
      <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 1.5 }}>
        Define cómo se prepara el mensaje al responder un ticket.
      </Typography>

      <FormControlLabel
        control={<Switch checked={activo} onChange={cambiar} disabled={guardando} />}
        label={
          <Box>
            <Typography variant="body2">Nota interna por defecto</Typography>
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              El mensaje se prepara como nota interna, visible solo para el equipo.
            </Typography>
          </Box>
        }
        sx={{ alignItems: "flex-start", m: 0, gap: 1 }}
      />

      <Box sx={{ mt: 1.5, display: "flex", flexDirection: "column", gap: 0.5 }}>
        {guardando && (
          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            Guardando…
          </Typography>
        )}
        {error && <Aviso>{error}</Aviso>}
        {exito && <Aviso tono="baja">{exito}</Aviso>}
      </Box>
    </Panel>
  );
}

function ContenidoPerfil({ perfil, onRecargar }) {
  const { user, company } = useAuth();

  const nombre = nombreCompleto(perfil) ?? "Usuario";

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Panel>
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 2,
            flexWrap: "wrap",
            mb: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h5">{nombre}</Typography>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              {perfil?.email ?? "Sin correo registrado"}
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Campo etiqueta="Rol">
              <StatusPill nombre={rolVisible(user) ?? "Sin rol"} />
            </Campo>
            <Campo etiqueta="Empresa">
              <Typography variant="body2">{company?.nombre ?? "—"}</Typography>
            </Campo>
          </Box>
        </Box>

        <BloqueAvatar perfil={perfil} onRecargar={onRecargar} />
      </Panel>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.15fr) minmax(0, 1fr)" },
          gap: 2,
          alignItems: "start",
        }}
      >
        <PanelContacto perfil={perfil} onGuardado={onRecargar} />
        <PanelSeguridad />
      </Box>

      <PanelPreferencias perfil={perfil} onGuardado={onRecargar} />
    </Box>
  );
}

/** Perfil propio con `GET /profile` y sus endpoints de actualización. */
export default function MiPerfilPage() {
  const { datos, cargando, error, recargar } = useAsyncData(() => obtenerPerfil(), []);

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Mi perfil"
        descripcion="Datos de contacto, seguridad y preferencias de tu cuenta."
      />

      {error && (
        <Panel sx={{ mb: 2, p: 1.5 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      {cargando && !datos && (
        <Panel sinPadding>
          <LoadingBlock filas={6} />
        </Panel>
      )}

      {!cargando && !error && !datos && (
        <Panel>
          <Typography variant="h5">Sin perfil</Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
            No fue posible obtener la información del perfil.
          </Typography>
        </Panel>
      )}

      {datos && <ContenidoPerfil key={datos.id ?? "perfil"} perfil={datos} onRecargar={recargar} />}
    </Box>
  );
}
