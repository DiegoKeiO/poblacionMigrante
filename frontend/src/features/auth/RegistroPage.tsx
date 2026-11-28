import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Check, UserPlus } from "lucide-react";
import { authApi } from "@/api/auth.api";
import { ApiError } from "@/api/client";
import { Alert, Button, cn, Field, Input, Select } from "@/components/ui";
import { rutaInicio, useAuth } from "./AuthContext";
import { AuthShell } from "./AuthShell";

const REQUISITOS = [
  { texto: "8 caracteres o más", ok: (p: string) => p.length >= 8 },
  { texto: "Recomendado: letras y números", ok: (p: string) => /[a-zA-Z]/.test(p) && /\d/.test(p) },
  { texto: "Máximo 72 caracteres", ok: (p: string) => p.length > 0 && p.length <= 72 },
];

export default function RegistroPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const instituciones = useQuery({ queryKey: ["instituciones"], queryFn: authApi.instituciones, staleTime: Infinity });

  const [form, setForm] = useState({ nombre_completo: "", correo: "", password: "", confirmar: "", institucion_id: "" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (campo: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  const cumplidos = useMemo(() => REQUISITOS.map((r) => r.ok(form.password)), [form.password]);
  const passwordValida = form.password.length >= 8 && form.password.length <= 72;
  const coincide = form.confirmar.length > 0 && form.confirmar === form.password;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!passwordValida) return setError("La contraseña debe tener entre 8 y 72 caracteres.");
    if (!coincide) return setError("Las contraseñas no coinciden.");
    setEnviando(true);
    try {
      const correo = form.correo.trim();
      await authApi.registro({
        nombre_completo: form.nombre_completo.trim(),
        correo,
        password: form.password,
        institucion_id: form.institucion_id,
      });
      try {
        const usuario = await login(correo, form.password);
        navigate(rutaInicio(usuario.rol), { replace: true });
      } catch {
        navigate("/login", { replace: true, state: { registrado: correo } });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la cuenta.");
      setEnviando(false);
    }
  }

  return (
    <AuthShell>
      <h2 className="text-2xl font-bold tracking-tight">Crear cuenta de especialista</h2>
      <p className="mt-1 text-sm text-slate-500">
        Las cuentas nuevas se crean con el rol <strong>Trabajador de ONG</strong>.
      </p>

      {error && <Alert tono="error" className="mt-6">{error}</Alert>}
      {instituciones.isError && (
        <Alert tono="error" className="mt-6">No se pudo cargar la lista de instituciones.</Alert>
      )}

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Nombre completo" htmlFor="nombre" requerido>
          <Input id="nombre" value={form.nombre_completo} onChange={set("nombre_completo")} minLength={3} maxLength={150} required autoFocus />
        </Field>

        <Field label="Correo institucional" htmlFor="correo" requerido>
          <Input id="correo" type="email" autoComplete="email" value={form.correo} onChange={set("correo")} required />
        </Field>

        <Field label="Institución" htmlFor="institucion" requerido>
          <Select id="institucion" value={form.institucion_id} onChange={set("institucion_id")} required disabled={instituciones.isLoading}>
            <option value="" disabled>
              {instituciones.isLoading ? "Cargando…" : "Seleccione su institución"}
            </option>
            {instituciones.data?.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nombre}
                {i.siglas ? ` (${i.siglas})` : ""}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contraseña" htmlFor="password" requerido>
            <Input id="password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} maxLength={72} required />
          </Field>
          <Field
            label="Confirmar contraseña"
            htmlFor="confirmar"
            requerido
            error={form.confirmar && !coincide ? "No coincide" : undefined}
          >
            <Input id="confirmar" type="password" autoComplete="new-password" value={form.confirmar} onChange={set("confirmar")} invalido={Boolean(form.confirmar) && !coincide} required />
          </Field>
        </div>

        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {REQUISITOS.map((r, i) => (
            <li key={r.texto} className={cn("flex items-center gap-1 text-xs transition-colors", cumplidos[i] ? "text-emerald-700" : "text-slate-400")}>
              <Check className="size-3.5" /> {r.texto}
            </li>
          ))}
        </ul>

        <Button type="submit" tamano="lg" bloque cargando={enviando} disabled={!form.institucion_id}>
          {!enviando && <UserPlus className="size-4" />}
          Crear cuenta
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        ¿Ya tiene cuenta?{" "}
        <Link to="/login" className="font-semibold text-brand-700 hover:underline">
          Inicie sesión
        </Link>
      </p>
    </AuthShell>
  );
}