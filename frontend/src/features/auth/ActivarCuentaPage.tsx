import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, KeyRound, LinkIcon, ShieldCheck } from "lucide-react";
import { authApi } from "@/api/auth.api";
import { ApiError } from "@/api/client";
import { Alert, Button, Cargando, cn, Field, Input } from "@/components/ui";
import { fechaHora, primerNombre } from "@/lib/formato";
import { rutaInicio, useAuth } from "./AuthContext";
import { AuthShell } from "./AuthShell";

const REQUISITOS = [
  { texto: "8 caracteres o más", ok: (p: string) => p.length >= 8 },
  { texto: "Recomendado: letras y números", ok: (p: string) => /[a-zA-Z]/.test(p) && /\d/.test(p) },
  { texto: "Máximo 72 caracteres", ok: (p: string) => p.length > 0 && p.length <= 72 },
];

export default function ActivarCuentaPage() {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();
  const enlace = useQuery({ queryKey: ["enlace", token], queryFn: () => authApi.consultarEnlace(token), staleTime: Infinity });

  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cumplidos = useMemo(() => REQUISITOS.map((r) => r.ok(password)), [password]);
  const valida = password.length >= 8 && password.length <= 72;
  const coincide = confirmar.length > 0 && confirmar === password;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!valida) return setError("La contraseña debe tener entre 8 y 72 caracteres.");
    if (!coincide) return setError("Las contraseñas no coinciden.");
    setEnviando(true);
    try {
      const usuario = iniciarSesion(await authApi.usarEnlace(token, password));
      navigate(rutaInicio(usuario.rol), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar la contraseña.");
      setEnviando(false);
    }
  }

  if (enlace.isLoading)
    return (
      <AuthShell>
        <Cargando texto="Verificando enlace…" />
      </AuthShell>
    );

  if (enlace.isError || !enlace.data)
    return (
      <AuthShell>
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600">
            <LinkIcon className="size-7" />
          </span>
          <h2 className="mt-4 text-2xl font-bold tracking-tight">Enlace no válido</h2>
          <p className="mt-2 text-sm text-slate-500">
            {enlace.error instanceof ApiError ? enlace.error.message : "No se pudo verificar el enlace."}
          </p>
          <p className="mt-2 text-sm text-slate-500">Los enlaces sirven una sola vez y vencen después de un tiempo.</p>
          <Link to="/login" className="mt-6 inline-block">
            <Button variante="secundario">Ir a iniciar sesión</Button>
          </Link>
        </div>
      </AuthShell>
    );

  const { tipo, nombre_completo, correo, institucion, expira } = enlace.data;
  const esInvitacion = tipo === "invitacion";

  return (
    <AuthShell>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        {esInvitacion ? <ShieldCheck className="size-6" /> : <KeyRound className="size-6" />}
      </span>
      <h2 className="mt-4 text-2xl font-bold tracking-tight">
        {esInvitacion ? `Bienvenido(a), ${primerNombre(nombre_completo)}` : "Restablecer contraseña"}
      </h2>
      <p className="mt-1 text-sm text-slate-500">
        {esInvitacion ? (
          <>
            Fue invitado(a) a <strong>{institucion}</strong> como trabajador(a) de la ONG. Defina su contraseña para activar
            su cuenta.
          </>
        ) : (
          <>Elija una nueva contraseña para su cuenta de <strong>{institucion}</strong>.</>
        )}
      </p>

      <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm">
        <p className="text-xs text-slate-500">Su usuario (correo)</p>
        <p className="font-semibold">{correo}</p>
        <p className="mt-1 text-xs text-slate-400">Este enlace vence el {fechaHora(expira)}</p>
      </div>

      {error && <Alert tono="error" className="mt-5">{error}</Alert>}

      <form onSubmit={onSubmit} className="mt-5 space-y-4">
        {/* Campo oculto para que el navegador asocie la contraseña al correo correcto */}
        <input type="email" name="username" autoComplete="username" value={correo} readOnly hidden />
        <Field label="Nueva contraseña" htmlFor="password" requerido>
          <Input id="password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={72} autoFocus required />
        </Field>
        <Field label="Confirmar contraseña" htmlFor="confirmar" requerido error={confirmar && !coincide ? "No coincide" : undefined}>
          <Input id="confirmar" type="password" autoComplete="new-password" value={confirmar} onChange={(e) => setConfirmar(e.target.value)} invalido={Boolean(confirmar) && !coincide} required />
        </Field>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {REQUISITOS.map((r, i) => (
            <li key={r.texto} className={cn("flex items-center gap-1 text-xs transition-colors", cumplidos[i] ? "text-emerald-700" : "text-slate-400")}>
              <Check className="size-3.5" /> {r.texto}
            </li>
          ))}
        </ul>
        <Button type="submit" tamano="lg" bloque cargando={enviando}>
          {esInvitacion ? "Activar cuenta e ingresar" : "Guardar contraseña e ingresar"}
        </Button>
      </form>
    </AuthShell>
  );
}