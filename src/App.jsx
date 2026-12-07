import { Navigate, Route, Routes } from "react-router-dom";

import AppRouter from "./routes/AppRouter";
import PageMetadata from "./components/PageMetadata";

/**
 * Punto de entrada.
 * El área operativa vive en las rutas históricas del proyecto
 * (/paneladministrador, /mis-tickets, /tickets/:id, …) con el nuevo tema;
 * landing, autenticación y accesos públicos conservan su implementación.
 */
export default function App() {
  return (
    <Routes>
      {/* Compatibilidad con el prototipo anterior */}
      <Route path="/app/*" element={<Navigate to="/paneladministrador" replace />} />

      <Route
        path="*"
        element={
          <>
            <PageMetadata />
            <AppRouter />
          </>
        }
      />
    </Routes>
  );
}
