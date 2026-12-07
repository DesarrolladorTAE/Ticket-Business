import { useMemo, useState } from "react";
import { Box, Button, TextField, Typography } from "@mui/material";
import RefreshRoundedIcon from "@mui/icons-material/RefreshRounded";

import { resumenMetricas } from "../services/api";
import { useAsyncData } from "../hooks/useAsyncData";
import { Aviso, BarraSimple, PageHeader, Panel, StatCard, fechaCorta } from "../ui/kit";

const hoyISO = () => new Date().toISOString().slice(0, 10);

const inicioMesISO = () => {
  const fecha = new Date();

  fecha.setDate(1);

  return fecha.toISOString().slice(0, 10);
};

function ListaDistribucion({ titulo, filas, total }) {
  return (
    <Panel>
      <Typography variant="h5" sx={{ mb: 1.5 }}>
        {titulo}
      </Typography>

      {filas.length === 0 && (
        <Typography variant="caption" sx={{ color: "text.disabled" }}>
          Sin datos en el periodo.
        </Typography>
      )}

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
        {filas.map((fila) => (
          <Box key={fila.label} sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 1 }}>
              <Typography variant="body2" sx={{ color: "text.primary", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {fila.label}
              </Typography>
              <Typography sx={(theme) => ({ ...theme.typography.mono, color: "text.secondary" })}>
                {fila.total}
              </Typography>
            </Box>
            <BarraSimple valor={fila.total} total={total} />
          </Box>
        ))}
      </Box>
    </Panel>
  );
}

/** Métricas de negocio sobre `GET /general-metrics/summary` (rango de fechas). */
export default function MetricasPage() {
  const [desde, setDesde] = useState(inicioMesISO);
  const [hasta, setHasta] = useState(hoyISO);

  const { datos, cargando, error, recargar } = useAsyncData(
    () => resumenMetricas({ desde, hasta }),
    [desde, hasta],
  );

  const resumen = datos?.summary ?? {};
  const series = useMemo(
    () => ({
      estados: datos?.tickets_by_status ?? [],
      sistemas: datos?.tickets_by_system ?? [],
      categorias: datos?.tickets_by_category ?? [],
    }),
    [datos],
  );

  const totalTickets = Number(resumen.total_tickets ?? 0);

  return (
    <Box sx={{ height: "100%", overflowY: "auto", px: 3, py: 2.5 }}>
      <PageHeader
        titulo="Métricas generales"
        descripcion={
          datos?.period
            ? `${fechaCorta(datos.period.date_from)} – ${fechaCorta(datos.period.date_to)} · alcance ${datos.context?.scope ?? "empresa"}`
            : "Resumen del periodo seleccionado"
        }
      >
        <TextField
          label="Desde"
          type="date"
          size="small"
          value={desde}
          onChange={(evento) => setDesde(evento.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 150 }}
        />
        <TextField
          label="Hasta"
          type="date"
          size="small"
          value={hasta}
          onChange={(evento) => setHasta(evento.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
          sx={{ width: 150 }}
        />
        <Button
          variant="outlined"
          size="small"
          startIcon={<RefreshRoundedIcon sx={{ fontSize: 16 }} />}
          onClick={recargar}
          disabled={cargando}
        >
          Actualizar
        </Button>
      </PageHeader>

      {error && (
        <Panel sx={{ mb: 2, p: 1.5 }}>
          <Aviso>{error}</Aviso>
        </Panel>
      )}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
          gap: 1.5,
          mb: 2,
        }}
      >
        <StatCard etiqueta="Tickets" valor={resumen.total_tickets ?? 0} detalle="en el periodo" />
        <StatCard etiqueta="Abiertos" valor={resumen.open_tickets ?? 0} detalle="sin resolver" tono="alta" />
        <StatCard etiqueta="Resueltos" valor={resumen.resolved_tickets ?? 0} detalle="cerrados o resueltos" tono="baja" />
        <StatCard etiqueta="Externos" valor={resumen.external_tickets ?? 0} detalle="vía API / público" />
        <StatCard etiqueta="Solicitudes API" valor={resumen.api_requests ?? 0} detalle="llamadas registradas" />
        <StatCard etiqueta="Errores API" valor={resumen.api_errors ?? 0} detalle="respuestas 4xx/5xx" tono="urgente" />
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        <ListaDistribucion titulo="Por estado" filas={series.estados} total={totalTickets} />
        <ListaDistribucion titulo="Por categoría" filas={series.sistemas} total={totalTickets} />
        <ListaDistribucion titulo="Por sección" filas={series.categorias} total={totalTickets} />
      </Box>
    </Box>
  );
}
