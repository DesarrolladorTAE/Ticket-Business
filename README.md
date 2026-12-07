# panel-ticket · frontend

Interfaz del sistema de tickets de The Business Ticket. Incluye la landing y
los accesos públicos heredados, y el **panel operativo nuevo** que consume la
API real.

Documentación de continuidad (arquitectura, contratos, despliegue y
pendientes): `../thebuissnesticket/docs/handoff/2026-12-07-PANEL-OPERATIVO.md`.

## Stack

- React 19 + Vite 8 + React Router 7.
- MUI 9 (`@mui/material`, `@mui/icons-material`) y Emotion.
- **Sin TypeScript, sin Tailwind, sin archivos CSS externos.** Todo el estilo
  se resuelve con `sx`, `styled` y el tema.
- Axios para HTTP (`src/services/axiosCliente.js`).

## Arranque

```bash
npm install
npm run dev -- --port 5173
```

- `.env.development` define `VITE_API_ORIGIN=https://api.thebusinessticket.com`.
  No contiene secretos y no hay backend local.
- El panel vive en `/paneladministrador` (login heredado en `/login`).
- `/app/*` redirige a `/paneladministrador`.

## Estructura

```
src/
  theme/theme.js              tema claro/oscuro, tokens y overrides
  operacion/
    services/api.js           única puerta HTTP (datos normalizados)
    services/adapters.js      Eloquent -> contrato de UI
    hooks/useAsyncData.js     carga con estados y recarga
    ui/kit.jsx                componentes base del panel
    shell/                    sidebar, navegación por rol, tema, sesión
    board/useArrastreTicket.js física del arrastre
    components/               tarjeta, alta de ticket, diálogo de resolución
    pages/                    una pantalla por ruta del proyecto
  routes/AppRouter.jsx        rutas públicas + panel
  modules/                    heredado; ya no está enrutado
```

Reglas de la capa de datos:

1. Las páginas no llaman Axios directamente: usan `operacion/services/api.js`.
2. Las respuestas se normalizan en `adapters.js`; las vistas no leen relaciones
   anidadas de Eloquent.
3. `position` ordena las tarjetas por columna; el `PATCH` de estado la envía
   junto con `status_id`.

## Rutas del panel

| Ruta | Pantalla | Roles |
|---|---|---|
| `/paneladministrador` | Tablero kanban | admin, supervisor, agent |
| `/mis-tickets` | Listado y filtros | todos |
| `/tickets/:id` | Detalle, mensajes, bitácora | todos |
| `/metricas-generales` | KPIs | todos |
| `/clientes` | Clientes | admin, supervisor, agent |
| `/agentes`, `/agents/nuevo` | Equipo | admin, supervisor |
| `/grupos-soporte` | Grupos | admin, supervisor |
| `/etiquetas`, `/sistemas`, `/secciones` | Catálogos | admin, supervisor |
| `/mi-empresa` | Empresa | admin |
| `/mi-perfil` | Perfil | admin, supervisor, agent |
| `/external-api/*` | API externa | admin |

El login, la landing y las rutas públicas conservan su diseño anterior.

## Diseño

- Sin sombras: `shadows` está anulado en el tema; los contenedores se delimitan
  con `1px solid theme.palette.divider`.
- Acento índigo reservado a CTA, estado activo y foco.
- Tokens propios: `palette.surface`, `palette.soft`, `palette.priority`,
  `palette.status`; fuente monoespaciada en `theme.typography.mono`.
- Tema persistido en `localStorage` (`panel-ticket:tema`) y respeto de
  `prefers-reduced-motion` en el arrastre.

## Verificación antes de subir

```bash
npx eslint src/operacion
npx vite build
```

QA con API simulada (opcional): `mock-api.mjs` en
`../qa-panel-ticket/` y `VITE_API_ORIGIN=http://127.0.0.1:4010 npm run dev -- --port 5174`.

## Despliegue

Producción en `/home/ticket-business-frontend` (VPS). Compilar con Node 22:

```bash
npm run build -- --outDir dist.next
mv dist dist.previous.$(date +%Y%m%d%H%M)
mv dist.next dist
```

No ejecutar `mv dist.next dist` con `dist` existente: anida el directorio.
Detalle completo, respaldos y reversión en el handoff enlazado arriba.
