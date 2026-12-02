import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { NoEncontrado } from "@/components/layout/NoEncontrado";
import { rutaInicio, useAuth } from "@/features/auth/AuthContext";
import { RequireAuth, SoloInvitados } from "@/features/auth/RequireAuth";
import LoginPage from "@/features/auth/LoginPage";
import PerfilFormPage from "@/features/perfiles/PerfilFormPage";
import ResultadoPage from "@/features/resultados/ResultadoPage";
import CasosPage from "@/features/casos/CasosPage";
import EstadisticasPage from "@/features/estadisticas/EstadisticasPage";
import AdminDashboardPage from "@/features/admin/AdminDashboardPage";
import EquipoPage from "@/features/admin/EquipoPage";
import ActivarCuentaPage from "@/features/auth/ActivarCuentaPage";
import VerificarPage from "@/features/verificacion/VerificarPage";

function Inicio() {
  const { usuario, cargando } = useAuth();
  if (cargando) return null;
  return <Navigate to={usuario ? rutaInicio(usuario.rol) : "/login"} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />

      {/* Público: enlace de invitación o de restablecimiento de contraseña */}
      <Route path="/activar/:token" element={<ActivarCuentaPage />} />
      <Route path="/verificar" element={<VerificarPage />} />
      <Route path="/verificar/:id" element={<VerificarPage />} />

      <Route element={<SoloInvitados />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Trabajador de ONG */}
      <Route element={<RequireAuth rol="trabajador" />}>
        <Route element={<AppLayout />}>
          <Route path="/casos" element={<CasosPage />} />
          <Route path="/perfiles/nuevo" element={<PerfilFormPage />} />
          <Route path="/perfiles/:id/editar" element={<PerfilFormPage />} />
          <Route path="/resultados/:id" element={<ResultadoPage />} />
          <Route path="/estadisticas" element={<EstadisticasPage />} />
        </Route>
      </Route>

      {/* Administrador */}
      <Route element={<RequireAuth rol="administrador" />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/equipo" element={<EquipoPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  );
}