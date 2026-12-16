import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  Divider,
  MenuItem,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";

import {
  crearTicket,
  listarClientes,
  listarEtiquetas,
  listarOpcionesSistemas,
  listarPrioridades,
  listarSecciones,
  mejorarTicketConIa,
} from "../services/api";
import { mensajeError } from "../hooks/useAsyncData";
import { Aviso, SelectBuscable } from "../ui/kit";
import BotonCopiarMarkdown from "./BotonCopiarMarkdown";
import DescripcionConVista from "./DescripcionConVista";
import MediaUploader from "./MediaUploader";

const enDosSemanas = () => {
  const fecha = new Date();

  fecha.setDate(fecha.getDate() + 14);

  return fecha.toISOString().slice(0, 10);
};

const FORMULARIO_VACIO = {
  titulo: "",
  descripcion: "",
  system_id: "",
  category_id: "",
  priority_id: "",
  client_id: "",
  due_date: enDosSemanas(),
  tag_ids: [],
};

const MINIMO_PROMPT = 15;

/**
 * Alta de ticket contra `POST /tickets` (multipart, tal como espera Laravel).
 *
 * Dos caminos sobre el mismo formulario:
 *  - Formulario: título y descripción escritos a mano.
 *  - Asistente IA: el usuario cuenta el problema y el backend lo corrige y
 *    estructura (`POST /ai/tickets/draft`). El borrador queda editable y no
 *    se crea nada hasta pulsar "Crear ticket".
 *
 * Los catálogos se cargan de la API; no hay listas fijas en el cliente.
 */
export default function TicketFormDialog({ abierto, onCerrar, onCreado }) {
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO);
  const [catalogos, setCatalogos] = useState({ sistemas: [], secciones: [], prioridades: [], etiquetas: [], clientes: [] });
  const [archivos, setArchivos] = useState([]);
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const [modo, setModo] = useState("manual");
  const [prompt, setPrompt] = useState("");
  const [mejorando, setMejorando] = useState(false);
  const [errorIa, setErrorIa] = useState(null);
  const [resumenIa, setResumenIa] = useState("");
  const [generado, setGenerado] = useState(false);

  useEffect(() => {
    if (!abierto) return;

    let vigente = true;

    const cargar = async () => {
      const [sistemas, secciones, prioridades, etiquetas, clientes] = await Promise.allSettled([
        listarOpcionesSistemas(),
        listarSecciones(),
        listarPrioridades(),
        listarEtiquetas(),
        listarClientes(),
      ]);

      if (!vigente) return;

      const valor = (resultado) => (resultado.status === "fulfilled" ? resultado.value : []);

      setCatalogos({
        sistemas: valor(sistemas),
        secciones: valor(secciones).filter((seccion) => Number(seccion.estado ?? 1) === 1),
        prioridades: valor(prioridades),
        etiquetas: valor(etiquetas).filter((etiqueta) => etiqueta.estado !== false),
        clientes: valor(clientes).filas ?? [],
      });

      setFormulario((previo) => ({
        ...previo,
        system_id: previo.system_id || valor(sistemas)[0]?.id || "",
        priority_id:
          previo.priority_id ||
          valor(prioridades).find((prioridad) => /media|normal/i.test(prioridad.nombre))?.id ||
          valor(prioridades)[0]?.id ||
          "",
      }));
    };

    cargar();

    return () => {
      vigente = false;
    };
  }, [abierto]);

  const seccionesDisponibles = useMemo(
    () =>
      catalogos.secciones.filter(
        (seccion) => String(seccion.system_id) === String(formulario.system_id),
      ),
    [catalogos.secciones, formulario.system_id],
  );

  const actualizar = (campo) => (evento) => {
    const valor = evento.target.value;

    setFormulario((previo) => {
      if (campo === "system_id") {
        return { ...previo, system_id: valor, category_id: "" };
      }

      return { ...previo, [campo]: valor };
    });
  };

  const asignar = (campo) => (valor) =>
    setFormulario((previo) => {
      if (campo === "system_id") {
        return { ...previo, system_id: valor, category_id: "" };
      }

      return { ...previo, [campo]: valor };
    });

  const alternarEtiqueta = (id) =>
    setFormulario((previo) => ({
      ...previo,
      tag_ids: previo.tag_ids.includes(id)
        ? previo.tag_ids.filter((valor) => valor !== id)
        : [...previo.tag_ids, id],
    }));

  const reiniciar = () => {
    setFormulario(FORMULARIO_VACIO);
    setArchivos([]);
    setError(null);
    setModo("manual");
    setPrompt("");
    setErrorIa(null);
    setResumenIa("");
    setGenerado(false);
  };

  const cerrar = () => {
    if (guardando) return;

    reiniciar();
    onCerrar();
  };

  const mejorar = async () => {
    const texto = prompt.trim();

    if (texto.length < MINIMO_PROMPT) {
      setErrorIa(`Escribe al menos ${MINIMO_PROMPT} caracteres para que el asistente entienda el problema.`);
      return;
    }

    setMejorando(true);
    setErrorIa(null);

    try {
      const borrador = await mejorarTicketConIa(texto);

      setFormulario((previo) => ({
        ...previo,
        titulo: borrador.titulo,
        descripcion: borrador.descripcion,
      }));
      setResumenIa(borrador.resumen);
      setGenerado(true);
    } catch (fallo) {
      setErrorIa(mensajeError(fallo, "No fue posible ordenar el texto. Intenta de nuevo."));
    } finally {
      setMejorando(false);
    }
  };

  const guardar = async () => {
    if (modo === "ia" && !generado && formulario.titulo.trim().length < 4) {
      setError("Genera el borrador con el asistente o cambia a Formulario para escribirlo a mano.");
      return;
    }
    if (formulario.titulo.trim().length < 4) {
      setError("El título necesita al menos 4 caracteres.");
      return;
    }
    if (formulario.descripcion.trim().length < 4) {
      setError("Describe el problema para que el equipo pueda atenderlo.");
      return;
    }
    if (!formulario.system_id || !formulario.category_id || !formulario.priority_id) {
      setError("Selecciona categoría, sección y prioridad.");
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const datos = new FormData();

      datos.append("titulo", formulario.titulo.trim());
      datos.append("descripcion", formulario.descripcion.trim());
      datos.append("system_id", formulario.system_id);
      datos.append("category_id", formulario.category_id);
      datos.append("priority_id", formulario.priority_id);
      datos.append("due_date", formulario.due_date);

      if (formulario.client_id) datos.append("client_id", formulario.client_id);
      formulario.tag_ids.forEach((id) => datos.append("tag_ids[]", id));
      archivos.forEach((archivo) => datos.append("archivos[]", archivo));

      const ticket = await crearTicket(datos);

      reiniciar();
      onCreado?.(ticket);
    } catch (fallo) {
      setError(mensajeError(fallo, "No fue posible crear el ticket."));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Dialog
      open={abierto}
      onClose={cerrar}
      aria-labelledby="nuevo-ticket-titulo"
      slotProps={{ paper: { sx: { width: 620, maxWidth: "calc(100% - 32px)" } } }}
    >
      <Box sx={{ px: 2.5, pt: 2.5, pb: 1.5 }}>
        <Typography id="nuevo-ticket-titulo" variant="h3">
          Nuevo ticket
        </Typography>
        <Typography variant="body2" sx={{ color: "text.secondary", mt: 0.25 }}>
          Escríbelo a mano o cuéntale el problema al asistente para que lo ordene.
        </Typography>
      </Box>

      <Divider />

      <Tabs
        value={modo}
        onChange={(_, valor) => {
          setModo(valor);
          setError(null);
        }}
        variant="fullWidth"
        aria-label="Modo de creación del ticket"
        sx={{ px: 2.5, minHeight: 42, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab value="manual" label="Formulario" sx={{ minHeight: 42 }} />
        <Tab value="ia" label="Asistente IA" sx={{ minHeight: 42 }} />
      </Tabs>

      <DialogContent sx={{ p: 2.5, display: "flex", flexDirection: "column", gap: 1.75 }}>
        {modo === "manual" ? (
          <>
            <TextField
              label="Título"
              size="small"
              autoFocus
              value={formulario.titulo}
              onChange={actualizar("titulo")}
              inputProps={{ maxLength: 200 }}
            />

            <DescripcionConVista
              valor={formulario.descripcion}
              onChange={actualizar("descripcion")}
              minRows={3}
              limite={4000}
              ayuda="Puedes usar Markdown: **negritas**, listas con guiones y enlaces."
            />
          </>
        ) : (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
            <Typography variant="body2" sx={{ color: "text.secondary" }}>
              Cuéntalo como se lo dirías a un compañero. El asistente corrige ortografía, ordena las
              ideas y respeta lo que escribiste; antes de crear el ticket podrás editar el resultado.
            </Typography>

            <TextField
              label="¿Qué pasó?"
              size="small"
              multiline
              minRows={6}
              autoFocus
              placeholder="Ej. ayer intenté entrar al sistema y la pantalla se quedó en blanco; no pude registrar las ventas del día…"
              value={prompt}
              onChange={(evento) => setPrompt(evento.target.value)}
              inputProps={{ maxLength: 6000 }}
              helperText={`${prompt.trim().length}/6000 · mínimo ${MINIMO_PROMPT} caracteres`}
            />

            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Button
                size="small"
                variant="contained"
                startIcon={<AutoAwesomeRoundedIcon sx={{ fontSize: 16 }} />}
                onClick={mejorar}
                disabled={guardando || mejorando || prompt.trim().length < MINIMO_PROMPT}
              >
                {mejorando ? "Ordenando…" : generado ? "Volver a ordenar" : "Ordenar y corregir"}
              </Button>

              {generado && <Chip size="small" label="Borrador listo" variant="outlined" />}
            </Box>

            {errorIa && <Aviso>{errorIa}</Aviso>}

            {generado && (
              <Box
                sx={{
                  border: 1,
                  borderColor: "divider",
                  borderRadius: "10px",
                  p: 1.75,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  backgroundColor: "background.paper",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
                  <Typography variant="overline" sx={{ color: "text.disabled" }}>
                    Borrador editable
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography variant="caption" sx={{ color: "text.disabled" }}>
                      Revísalo antes de crear
                    </Typography>
                    <BotonCopiarMarkdown
                      contenido={`# ${formulario.titulo || "Borrador de ticket"}\n\n${formulario.descripcion || ""}`.trimEnd() + "\n"}
                      disabled={!formulario.descripcion?.trim()}
                    />
                  </Box>
                </Box>

                <TextField
                  label="Título"
                  size="small"
                  value={formulario.titulo}
                  onChange={actualizar("titulo")}
                  inputProps={{ maxLength: 200 }}
                />

                <DescripcionConVista
                  valor={formulario.descripcion}
                  onChange={actualizar("descripcion")}
                  etiqueta="Descripción del borrador"
                  minRows={8}
                  limite={4000}
                  ayuda="Revisa la vista previa: así lo verá quien atienda el ticket."
                />

                {resumenIa && (
                  <Typography variant="caption" sx={{ color: "text.secondary" }}>
                    {resumenIa}
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        )}

        <Divider />

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.75 }}>
          <SelectBuscable
            etiqueta="Categoría"
            opciones={catalogos.sistemas}
            valor={formulario.system_id}
            onChange={asignar("system_id")}
            placeholder="Buscar categoría…"
          />

          <SelectBuscable
            etiqueta="Sección"
            opciones={seccionesDisponibles}
            valor={formulario.category_id}
            onChange={asignar("category_id")}
            disabled={seccionesDisponibles.length === 0}
            helperText={seccionesDisponibles.length === 0 ? "Esta categoría no tiene secciones" : undefined}
            placeholder="Buscar sección…"
          />

          <TextField
            select
            label="Prioridad"
            size="small"
            value={formulario.priority_id}
            onChange={actualizar("priority_id")}
          >
            {catalogos.prioridades.map((prioridad) => (
              <MenuItem key={prioridad.id} value={prioridad.id}>
                {prioridad.nombre}
              </MenuItem>
            ))}
          </TextField>

          <TextField
            label="Vencimiento"
            type="date"
            size="small"
            value={formulario.due_date}
            onChange={actualizar("due_date")}
            slotProps={{ inputLabel: { shrink: true } }}
          />

          {catalogos.clientes.length > 0 && (
            <SelectBuscable
              etiqueta="Cliente"
              opciones={catalogos.clientes}
              valor={formulario.client_id}
              onChange={asignar("client_id")}
              permitirVacio
              textoVacio="Sin cliente asociado"
              placeholder="Buscar cliente…"
              sx={{ gridColumn: { sm: "1 / -1" } }}
            />
          )}
        </Box>

        {catalogos.etiquetas.length > 0 && (
          <Box>
            <Typography variant="overline" sx={{ color: "text.disabled" }}>
              Etiquetas
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 0.5 }}>
              {catalogos.etiquetas.map((etiqueta) => {
                const activa = formulario.tag_ids.includes(etiqueta.id);

                return (
                  <Chip
                    key={etiqueta.id}
                    label={etiqueta.nombre}
                    size="small"
                    onClick={() => alternarEtiqueta(etiqueta.id)}
                    variant={activa ? "filled" : "outlined"}
                    sx={
                      activa
                        ? (theme) => ({
                            backgroundColor: theme.palette.action.selected,
                            color: theme.palette.primary.main,
                          })
                        : undefined
                    }
                  />
                );
              })}
            </Box>
          </Box>
        )}

        <MediaUploader archivos={archivos} onChange={setArchivos} disabled={guardando} />

        {error && <Aviso>{error}</Aviso>}
      </DialogContent>

      <Divider />

      <DialogActions sx={{ p: 2 }}>
        <Button variant="text" onClick={cerrar} disabled={guardando}>
          Cancelar
        </Button>
        <Button variant="contained" onClick={guardar} disabled={guardando || mejorando}>
          {guardando ? "Creando…" : "Crear ticket"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
