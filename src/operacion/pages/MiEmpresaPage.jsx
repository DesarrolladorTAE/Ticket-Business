import { useMemo, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import BusinessRoundedIcon from "@mui/icons-material/BusinessRounded";

import { actualizarEmpresa, listarEmpresas } from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import { useAuth } from "../../auth/context/AuthContext";
import { Aviso, Campo, LoadingBlock, PageHeader, Panel } from "../ui/kit";

const valorTexto = (valor) => (valor === null || valor === undefined || valor === "" ? "—" : valor);

const mensajeDeError = (error) => {
  const errores = error?.response?.data?.errors;

  if (errores && typeof errores === "object") {
    const primero = Object.values(errores).flat()[0];

    if (primero) return String(primero);
  }

  return (
    error?.response?.data?.message ??
    error?.message ??
    "No fue posible guardar los datos de la empresa."
  );
};

const formularioDesde = (empresa) => ({
  nombre: empresa?.nombre ?? "",
  razon_social: empresa?.razon_social ?? "",
  correo: empresa?.correo ?? "",
  telefono: empresa?.telefono ?? "",
  direccion: empresa?.direccion ?? "",
});

function FormularioEmpresa({ empresa, onGuardado }) {
  const [formulario, setFormulario] = useState(() => formularioDesde(empresa));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [exito, setExito] = useState(null);

  const logotipo = empresa?.logo_url ?? empresa?.logo ?? null;

  const cambiar = (evento) => {
    const { name, value } = evento.target;

    setFormulario((previo) => ({ ...previo, [name]: value }));
    setError(null);
    setExito(null);
  };

  const guardar = async (evento) => {
    evento.preventDefault();

    const nombre = formulario.nombre.trim();

    if (!nombre) {
      setError("El nombre de la empresa es obligatorio.");
      return;
    }

    setGuardando(true);
    setError(null);
    setExito(null);

    try {
      await actualizarEmpresa(empresa.id, {
        nombre,
        razon_social: formulario.razon_social.trim() || null,
        correo: formulario.correo.trim() || null,
        telefono: formulario.telefono.trim() || null,
        direccion: formulario.direccion.trim() || null,
      });

      setExito("Los datos de la empresa se guardaron correctamente.");
      onGuardado?.();
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Box
      component="form"
      onSubmit={guardar}
      sx={{ display: "flex", flexDirection: "column", gap: 2 }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: "10px",
            border: 1,
            borderColor: "divider",
            display: "grid",
            placeItems: "center",
            overflow: "hidden",
            color: "text.disabled",
          }}
        >
          {logotipo ? (
            <Box
              component="img"
              src={logotipo}
              alt={`Logotipo de ${empresa.nombre}`}
              sx={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          ) : (
            <BusinessRoundedIcon sx={{ fontSize: 22 }} />
          )}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" sx={{ color: "text.primary" }}>
            {valorTexto(empresa.nombre)}
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary", display: "block" }}>
            La edición del logotipo estará disponible más adelante. Por ahora solo se muestra el
            actual.
          </Typography>
        </Box>
      </Box>

      <TextField
        label="Nombre"
        name="nombre"
        size="small"
        required
        value={formulario.nombre}
        onChange={cambiar}
        disabled={guardando}
        slotProps={{ htmlInput: { maxLength: 150 } }}
      />

      <TextField
        label="Razón social"
        name="razon_social"
        size="small"
        value={formulario.razon_social}
        onChange={cambiar}
        disabled={guardando}
        slotProps={{ htmlInput: { maxLength: 200 } }}
      />

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
        <TextField
          label="Correo"
          name="correo"
          type="email"
          size="small"
          value={formulario.correo}
          onChange={cambiar}
          disabled={guardando}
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
      </Box>

      <TextField
        label="Dirección"
        name="direccion"
        size="small"
        multiline
        minRows={2}
        value={formulario.direccion}
        onChange={cambiar}
        disabled={guardando}
      />

      {error && <Aviso>{error}</Aviso>}
      {exito && <Aviso tono="baja">{exito}</Aviso>}

      <Box>
        <Button type="submit" variant="contained" disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar cambios"}
        </Button>
      </Box>
    </Box>
  );
}

/** Empresa activa con `GET /companies` y `PUT /companies/{id}`. */
export default function MiEmpresaPage() {
  const { company } = useAuth();
  const { datos, cargando, error, recargar } = useAsyncData(() => listarEmpresas(), []);

  const empresas = useMemo(() => (Array.isArray(datos) ? datos : []), [datos]);

  const empresa = useMemo(() => {
    if (empresas.length === 0) return null;

    const coincidencia = empresas.find((fila) => String(fila.id) === String(company?.id));

    return coincidencia ?? empresas[0];
  }, [empresas, company?.id]);

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Mi empresa"
        descripcion="Datos generales de la empresa activa en tu sesión."
      />

      {error && (
        <Panel sx={{ mb: 2, p: 1.5 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      {cargando && !datos && (
        <Panel sinPadding sx={{ mb: 2 }}>
          <LoadingBlock filas={5} />
        </Panel>
      )}

      {!cargando && !error && !empresa && (
        <Panel>
          <Typography variant="h5">Sin empresa activa</Typography>
          <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.5 }}>
            No se encontró una empresa asociada a tu cuenta. Contacta al administrador.
          </Typography>
        </Panel>
      )}

      {empresa && (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.6fr) minmax(0, 1fr)" },
            gap: 2,
            alignItems: "start",
          }}
        >
          <Panel>
            <Typography variant="h5" sx={{ mb: 0.5 }}>
              Datos generales
            </Typography>
            <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 2 }}>
              La edición de estos datos aplica sobre la empresa activa. No es posible crear empresas
              nuevas desde esta pantalla.
            </Typography>

            <FormularioEmpresa key={empresa.id} empresa={empresa} onGuardado={recargar} />
          </Panel>

          <Panel>
            <Typography variant="h5" sx={{ mb: 1.5 }}>
              Identificación
            </Typography>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
              <Campo etiqueta="Identificador">
                <Typography variant="body2" sx={(theme) => ({ ...theme.typography.mono })}>
                  {valorTexto(empresa.id)}
                </Typography>
              </Campo>

              <Campo etiqueta="Nombre">
                <Typography variant="body2">{valorTexto(empresa.nombre)}</Typography>
              </Campo>

              <Campo etiqueta="Razón social">
                <Typography variant="body2">{valorTexto(empresa.razon_social)}</Typography>
              </Campo>

              <Campo etiqueta="Correo">
                <Typography variant="body2">{valorTexto(empresa.correo)}</Typography>
              </Campo>

              <Campo etiqueta="Teléfono">
                <Typography variant="body2">{valorTexto(empresa.telefono)}</Typography>
              </Campo>

              <Campo etiqueta="Dirección">
                <Typography variant="body2" sx={{ whiteSpace: "pre-line" }}>
                  {valorTexto(empresa.direccion)}
                </Typography>
              </Campo>
            </Box>
          </Panel>
        </Box>
      )}
    </Box>
  );
}
