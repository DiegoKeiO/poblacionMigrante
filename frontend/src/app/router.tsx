import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { EnConstruccion } from "@/components/layout/EnConstruccion";
import { NoEncontrado } from "@/components/layout/NoEncontrado";
import { rutaInicio, useAuth } from "@/features/auth/AuthContext";
import LoginPage from "@/features/auth/LoginPage";
import RegistroPage from "@/features/auth/RegistroPage";
import PerfilFormPage from "@/features/perfiles/PerfilFormPage";
import { RequireAuth, SoloInvitados } from "@/features/auth/RequireAuth";

function Inicio() {
  const { usuario, cargando } = useAuth();
  if (cargando) return null;
  return <Navigate to={usuario ? rutaInicio(usuario.rol) : "/login"} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />

      <Route element={<SoloInvitados />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
      </Route>

      {/* Trabajador de ONG */}
      <Route element={<RequireAuth rol="trabajador" />}>
        <Route element={<AppLayout />}>
          <Route path="/casos" element={<EnConstruccion titulo="Mis casos" />} />
          <Route path="/perfiles/nuevo" element={<PerfilFormPage />} />
          <Route path="/perfiles/:id/editar" element={<PerfilFormPage />} />
          <Route path="/resultados/:id" element={<EnConstruccion titulo="Resultado de la predicción" />} />
          <Route path="/estadisticas" element={<EnConstruccion titulo="Estadísticas" />} />
        </Route>
      </Route>

      {/* Administrador */}
      <Route element={<RequireAuth rol="administrador" />}>
        <Route element={<AppLayout />}>
          <Route path="/admin" element={<EnConstruccion titulo="Dashboard institucional" />} />
        </Route>
      </Route>

      <Route path="*" element={<NoEncontrado />} />
    </Routes>
  );
}