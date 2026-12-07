import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  TextField,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";

import { crearAgente } from "../services/api";
import { mensajeError } from "../hooks/useAsyncData";
import { Aviso, PageHeader, Panel } from "../ui/kit";

const FORMULARIO_VACIO = {
  name: "",
  apellido_paterno: "",
  apellido_materno: "",
  telefono: "",
  email: "",
  password: "",
};

/** Alta de agente en página completa (`POST /agents`). */
export default function NuevoAgentePage() {
  const navigate = useNavigate();
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [cuentaExistente, setCuentaExistente] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);

  const actualizar = (campo) => (evento) =>
    setFormulario((previo) => ({ ...previo, [campo]: evento.target.value }));

  const cancelar = () => {
    if (guardando) return;

    navigate("/agentes");
  };

  const guardar = async () => {
    const email = formulario.email.trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Escribe un correo válido.");
      return;
    }

    if (!cuentaExistente) {
      if (!formulario.name.trim()) {
        setError("El nombre es obligatorio.");
        return;
      }
      if (!/^\d{10}$/.test(formulario.telefono.trim())) {
        setError("El teléfono debe tener 10 dígitos.");
        return;
      }
      if (formulario.password.length < 8) {
        setError("La contraseña necesita al menos 8 caracteres.");
        return;
      }
    }

    setGuardando(true);
    setError(null);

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
      navigate("/agentes");
    } catch (fallo) {
      setError(mensajeError(fallo, "No fue posible registrar al agente."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader titulo="Nuevo agente" descripcion="Alta de una cuenta del equipo de soporte">
        <Button
          variant="text"
          startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 17 }} />}
          onClick={cancelar}
          disabled={guardando}
        >
          Volver al listado
        </Button>
      </PageHeader>

      <Panel sx={{ maxWidth: 640 }}>
        <Typography variant="h3" sx={{ mb: 0.25 }}>
          Datos del agente
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mb: 2 }}>
          Registra una cuenta nueva o vincula una cuenta existente por correo.
        </Typography>

        <Divider sx={{ mb: 2 }} />

        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={cuentaExistente}
              onChange={(evento) => setCuentaExistente(evento.target.checked)}
              disabled={guardando}
            />
          }
          label={<Typography variant="body2">Es una cuenta existente</Typography>}
          sx={{ mb: 1 }}
        />

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
          <TextField
            label="Correo"
            size="small"
            type="email"
            value={formulario.email}
            onChange={actualizar("email")}
            disabled={guardando}
            autoFocus
          />

          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.75 }}>
            <TextField
              label="Nombre"
              size="small"
              value={formulario.name}
              onChange={actualizar("name")}
              disabled={guardando || cuentaExistente}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
            <TextField
              label="Apellido paterno"
              size="small"
              value={formulario.apellido_paterno}
              onChange={actualizar("apellido_paterno")}
              disabled={guardando || cuentaExistente}
            />
            <TextField
              label="Apellido materno"
              size="small"
              value={formulario.apellido_materno}
              onChange={actualizar("apellido_materno")}
              disabled={guardando || cuentaExistente}
            />
            <TextField
              label="Teléfono"
              size="small"
              value={formulario.telefono}
              onChange={actualizar("telefono")}
              disabled={guardando || cuentaExistente}
              helperText="10 dígitos"
              slotProps={{ htmlInput: { maxLength: 10, inputMode: "numeric" } }}
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
            {!cuentaExistente && (
              <TextField
                label="Contraseña"
                size="small"
                type="password"
                value={formulario.password}
                onChange={actualizar("password")}
                disabled={guardando}
                helperText="Mínimo 8 caracteres"
                sx={{ gridColumn: { sm: "1 / -1" } }}
              />
            )}
          </Box>

          <Typography variant="caption" sx={{ color: "text.secondary" }}>
            {cuentaExistente
              ? "Se vinculará la cuenta existente con ese correo; no se crea un usuario nuevo."
              : "La cuenta se crea con rol de agente; el rol puede ajustarse después desde el listado."}
          </Typography>

          {error && <Aviso>{error}</Aviso>}

          <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1, mt: 0.5 }}>
            <Button variant="text" onClick={cancelar} disabled={guardando}>
              Cancelar
            </Button>
            <Button variant="contained" onClick={guardar} disabled={guardando}>
              {guardando ? "Guardando…" : "Registrar agente"}
            </Button>
          </Box>
        </Box>
      </Panel>
    </Box>
  );
}
