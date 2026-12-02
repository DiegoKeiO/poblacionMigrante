import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, LogIn } from "lucide-react";
import { ApiError } from "@/api/client";
import { Alert, Button, Field, Input } from "@/components/ui";
import { rutaInicio, useAuth } from "./AuthContext";
import { AuthShell } from "./AuthShell";

export default function LoginPage() {
  const { login, sesionVencida } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const desde = (location.state as { desde?: string; registrado?: string } | null)?.desde;
  const registrado = (location.state as { registrado?: string } | null)?.registrado;

  const [correo, setCorreo] = useState(registrado ?? "");
  const [password, setPassword] = useState("");
  const [verPassword, setVerPassword] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ayudaClave, setAyudaClave] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const usuario = await login(correo.trim(), password);
      const destino = desde && desde.startsWith(rutaInicio(usuario.rol)) ? desde : rutaInicio(usuario.rol);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo iniciar sesión.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell>
      <h2 className="text-2xl font-bold tracking-tight">Iniciar sesión</h2>
      <p className="mt-1 text-sm text-slate-500">
        Ingrese con su correo institucional. El sistema le mostrará las opciones de su rol.
      </p>

      <div className="mt-6 space-y-3">
        {sesionVencida && (
          <Alert tono="aviso" titulo="Su sesión venció.">
            Por seguridad, vuelva a ingresar.
          </Alert>
        )}
        {registrado && <Alert tono="exito" titulo="Cuenta creada.">Ya puede iniciar sesión.</Alert>}
        {error && <Alert tono="error">{error}</Alert>}
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-5">
        <Field label="Correo institucional" htmlFor="correo">
          <Input
            id="correo"
            type="email"
            autoComplete="username"
            placeholder="nombre@institucion.org.pe"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
            autoFocus
          />
        </Field>

        <Field
          label="Contraseña"
          htmlFor="password"
          ayuda={
            <button type="button" onClick={() => setAyudaClave((v) => !v)} className="font-semibold text-brand-700 hover:underline">
              ¿Olvidó su contraseña?
            </button>
          }
        >
          <div className="relative">
            <Input
              id="password"
              type={verPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setVerPassword((v) => !v)}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-400 hover:text-slate-700"
              aria-label={verPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {verPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>

        {ayudaClave && (
          <div className="flex animate-aparecer gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            <KeyRound className="mt-0.5 size-4 shrink-0 text-brand-700" />
            <p>
              Por seguridad, la contraseña se restablece con un enlace que genera el <strong>administrador de su
              institución</strong>. Pídale un enlace de restablecimiento: al abrirlo podrá elegir una nueva contraseña.
            </p>
          </div>
        )}

        <Button type="submit" tamano="lg" bloque cargando={enviando}>
          {!enviando && <LogIn className="size-4" />}
          Ingresar a la plataforma
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        ¿No tiene cuenta? Solicite una invitación al administrador de su institución.
      </p>
      <p className="mt-2 text-center text-sm text-slate-500">
        ¿Recibió un informe?{" "}
        <Link to="/verificar" className="font-semibold text-brand-700 hover:underline">
          Verifique su autenticidad
        </Link>
      </p>
      <p className="mt-8 text-center text-xs text-slate-400">
        Tratamiento de datos conforme a la Ley N.° 29733 de Protección de Datos Personales.
      </p>
    </AuthShell>
  );
}