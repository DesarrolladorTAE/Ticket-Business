import { Navigate, Route, Routes } from "react-router-dom";

import { useAuth } from "../auth/context/AuthContext";

import IniciarSesion from "../auth/pages/IniciarSesion";
import Registro from "../auth/pages/Registro";
import OlvideContrasena from "../auth/pages/OlvideContrasena";
import RestablecerContrasena from "../auth/pages/RestablecerContrasena";
import VerificarCorreo from "../auth/pages/VerificarCorreo";
import SeleccionarEmpresa from "../auth/pages/SeleccionarEmpresa";

import TicketPublicoCrear from "../modules/tickets/pages/TicketPublicoCrear";
import TicketPublicoHistorial from "../modules/tickets/pages/TicketPublicoHistorial";
import TicketCompartido from "../modules/tickets/pages/TicketCompartido";

import LandingPage from "../landing/pages/LandingPage";
import ComoFuncionaPage from "../landing/pages/ComoFuncionaPage";
import BeneficiosPage from "../landing/pages/BeneficiosPage";

import RutaProtegida from "./Rutaprotegida";
import { TemaOperativo } from "../operacion/shell/TemaOperativo";
import OperationShell from "../operacion/shell/OperationShell";

import TableroPage from "../operacion/pages/TableroPage";
import MisTicketsPage from "../operacion/pages/MisTicketsPage";
import TicketDetallePage from "../operacion/pages/TicketDetallePage";
import MetricasPage from "../operacion/pages/MetricasPage";
import ClientesPage from "../operacion/pages/ClientesPage";
import AgentesPage from "../operacion/pages/AgentesPage";
import NuevoAgentePage from "../operacion/pages/NuevoAgentePage";
import GruposSoportePage from "../operacion/pages/GruposSoportePage";
import EtiquetasPage from "../operacion/pages/EtiquetasPage";
import SistemasPage from "../operacion/pages/SistemasPage";
import SeccionesPage from "../operacion/pages/SeccionesPage";
import MiEmpresaPage from "../operacion/pages/MiEmpresaPage";
import MiPerfilPage from "../operacion/pages/MiPerfilPage";
import ApiExternaPage from "../operacion/pages/ApiExternaPage";

const normalizarRol = (rol) =>
  String(rol || "")
    .trim()
    .toLowerCase();

const ROLES_OPERACION = ["Administrador", "admin", "Agente", "agent", "Supervisor", "supervisor"];
const ROLES_GESTION = ["Administrador", "admin", "Supervisor", "supervisor"];
const ROLES_TODOS = [...ROLES_OPERACION, "Cliente", "client"];
const ROLES_ADMIN = ["Administrador", "admin"];

function RutaPorRol({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  /*
   * El rol de la empresa actual tiene prioridad sobre los roles globales:
   * un usuario puede ser Administrador en una empresa y Cliente en otra.
   */
  const companyRole = normalizarRol(user?.company_role || user?.role);
  const rolesGlobales = Array.isArray(user?.roles) ? user.roles.map((rol) => normalizarRol(rol)) : [];
  const userRoles = companyRole ? [companyRole] : rolesGlobales;
  const rolesPermitidos = roles.map((rol) => normalizarRol(rol));
  const permitido = rolesPermitidos.some((rolPermitido) => userRoles.includes(rolPermitido));

  if (!permitido) {
    return <Navigate to="/mis-tickets" replace />;
  }

  return children;
}

function AppRouter() {
  return (
    <Routes>
      {/* PÚBLICO */}
      <Route path="/beneficios" element={<BeneficiosPage />} />
      <Route path="/como-funciona" element={<ComoFuncionaPage />} />
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<IniciarSesion />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/olvide-contrasena" element={<OlvideContrasena />} />
      <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
      <Route path="/verificar-correo" element={<VerificarCorreo />} />

      <Route path="/public/s/:systemId/:prefix" element={<TicketPublicoCrear />} />
      <Route path="/public/tickets/:trackingCode" element={<TicketPublicoHistorial />} />
      <Route path="/public/shared-tickets/:trackingCode" element={<TicketCompartido />} />

      <Route
        path="/seleccionar-empresa"
        element={
          <RutaProtegida>
            <SeleccionarEmpresa />
          </RutaProtegida>
        }
      />

      {/* ÁREA OPERATIVA (mismas rutas del proyecto, nuevo sistema de diseño) */}
      <Route
        element={
          <RutaProtegida>
            <TemaOperativo>
              <OperationShell />
            </TemaOperativo>
          </RutaProtegida>
        }
      >
        <Route
          path="/paneladministrador"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <TableroPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/metricas-generales"
          element={
            <RutaPorRol roles={ROLES_TODOS}>
              <MetricasPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/mis-tickets"
          element={
            <RutaPorRol roles={ROLES_TODOS}>
              <MisTicketsPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/tickets/:id"
          element={
            <RutaPorRol roles={ROLES_TODOS}>
              <TicketDetallePage />
            </RutaPorRol>
          }
        />

        <Route path="/tickets/nuevo" element={<Navigate to="/mis-tickets" replace />} />

        <Route
          path="/clientes"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <ClientesPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/agentes"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <AgentesPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/agents/nuevo"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <NuevoAgentePage />
            </RutaPorRol>
          }
        />

        <Route
          path="/grupos-soporte"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <GruposSoportePage />
            </RutaPorRol>
          }
        />

        <Route
          path="/etiquetas"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <EtiquetasPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/sistemas"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <SistemasPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/secciones"
          element={
            <RutaPorRol roles={ROLES_GESTION}>
              <SeccionesPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/mi-empresa"
          element={
            <RutaPorRol roles={ROLES_ADMIN}>
              <MiEmpresaPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/mi-perfil"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <MiPerfilPage />
            </RutaPorRol>
          }
        />

        <Route
          path="/external-api"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <ApiExternaPage />
            </RutaPorRol>
          }
        />
        <Route
          path="/external-api/documentacion"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <ApiExternaPage />
            </RutaPorRol>
          }
        />
        <Route
          path="/external-api/tokens"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <ApiExternaPage />
            </RutaPorRol>
          }
        />
        <Route
          path="/external-api/logs"
          element={
            <RutaPorRol roles={ROLES_OPERACION}>
              <ApiExternaPage />
            </RutaPorRol>
          }
        />
      </Route>

      {/* CATCH ALL */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default AppRouter;
