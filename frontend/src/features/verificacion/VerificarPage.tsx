import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BadgeCheck, CircleX, LogIn, ScanLine, Search, ShieldCheck } from "lucide-react";
import { ApiError } from "@/api/client";
import { verificacionApi } from "@/api/verificacion.api";
import type { Verificacion } from "@/api/types";
import { Logo } from "@/components/layout/Logo";
import { BotonTema } from "@/components/layout/BotonTema";
import { Alert, Button, Cargando, Field, Input } from "@/components/ui";
import { fechaHora } from "@/lib/formato";

function formatearCodigo(v: string) {
  const c = v.replace(/[^0-9a-zA-Z]/g, "").toUpperCase().slice(0, 12);
  return c.match(/.{1,4}/g)?.join("-") ?? "";
}

function Resultado({ datos }: { datos: Verificacion }) {
  if (!datos.valido)
    return (
      <div className="animate-aparecer rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
        <CircleX className="mx-auto size-12 text-red-500" />
        <h2 className="mt-3 text-xl font-bold text-red-800">No se pudo verificar el documento</h2>
        <p className="mt-2 text-sm text-red-700">
          Los códigos no corresponden a ningún informe emitido por EmpleoIA Migrante. Revise que estén bien escritos; si
          el problema continúa, el documento podría haber sido alterado.
        </p>
      </div>
    );

  const filas: [string, string][] = [
    ["Código de perfil", datos.codigo_perfil],
    ["Resultado emitido", datos.resultado],
    ["Fecha de emisión", fechaHora(datos.fecha)],
    ["Institución", datos.institucion],
    ["Versión del modelo", datos.version_modelo],
  ];
  return (
    <div className="animate-aparecer overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-sm">
      <div className="flex items-center gap-4 bg-emerald-50 p-5">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/30">
          <BadgeCheck className="size-8" />
        </span>
        <div>
          <h2 className="text-xl font-bold text-emerald-900">Documento auténtico</h2>
          <p className="text-sm text-emerald-800">Este informe fue emitido por EmpleoIA Migrante y no ha sido modificado.</p>
        </div>
      </div>
      <dl className="divide-y divide-slate-100 px-5">
        {filas.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 py-3 text-sm">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right font-semibold text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
      {datos.hay_evaluacion_posterior && (
        <div className="flex gap-3 border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          <p>
            Existe una <strong>evaluación más reciente</strong> para este perfil. Este documento es auténtico, pero podría
            no reflejar la situación actual.
          </p>
        </div>
      )}
    </div>
  );
}

export default function VerificarPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const codigoUrl = params.get("codigo") ?? "";
  const perfilUrl = params.get("perfil") ?? "";

  const modo = id && codigoUrl ? "enlace" : perfilUrl && codigoUrl ? "codigos" : null;

  const codigoInicial = modo === "codigos" ? formatearCodigo(codigoUrl) : "";
  const [perfil, setPerfil] = useState(perfilUrl);
  const [codigo, setCodigo] = useState(codigoInicial);
  useEffect(() => setCodigo(codigoInicial), [codigoInicial]);
  useEffect(() => setPerfil(perfilUrl), [perfilUrl]);
  const consulta = useQuery({
    queryKey: ["verificar", modo, id, perfilUrl, codigoUrl],
    queryFn: () => (modo === "enlace" ? verificacionApi.porEnlace(id!, codigoUrl) : verificacionApi.porCodigos(perfilUrl, codigoUrl)),
    enabled: modo !== null,
    retry: false,
    staleTime: Infinity,
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams({ perfil: perfil.trim().toUpperCase(), codigo });
    navigate(`/verificar?${q.toString()}`);
  }

  const codigoCompleto = codigo.replace(/-/g, "").length === 12;

  return (
    <div className="min-h-full bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Logo subtitulo="Verificación de informes" />
          <div className="flex items-center gap-2">
            <BotonTema />
            <Link to="/login" className="flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
              <LogIn className="size-4" /> Personal de ONG
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div className="text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-brand-700">
            <ShieldCheck className="size-6" />
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">Verificar un informe de empleabilidad</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
            Compruebe que un informe PDF fue emitido por EmpleoIA Migrante. La verificación no muestra datos personales: solo
            el resultado, la fecha y la institución que lo emitió.
          </p>
        </div>

        {modo && (consulta.isLoading ? (
          <Cargando texto="Verificando documento…" />
        ) : consulta.isError ? (
          <Alert tono="error">{consulta.error instanceof ApiError ? consulta.error.message : "No se pudo verificar en este momento."}</Alert>
        ) : consulta.data ? (
          <Resultado datos={consulta.data} />
        ) : null)}

        <form onSubmit={onSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-start gap-3">
            <ScanLine className="mt-0.5 size-5 shrink-0 text-slate-400" />
            <p className="text-sm text-slate-600">
              {modo ? "¿Desea verificar otro documento? " : ""}
              Escanee el código QR del informe o escriba los dos códigos que aparecen en el recuadro
              <strong> «Verificación de autenticidad»</strong>, al final del documento.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Field label="Código de perfil" htmlFor="v-perfil">
              <Input id="v-perfil" value={perfil} onChange={(e) => setPerfil(e.target.value.toUpperCase())} placeholder="MIG-XXXXXXXX" maxLength={30} required className="font-mono" />
            </Field>
            <Field label="Código de verificación" htmlFor="v-codigo">
              <Input id="v-codigo" value={codigo} onChange={(e) => setCodigo(formatearCodigo(e.target.value))} placeholder="XXXX-XXXX-XXXX" required className="font-mono tracking-wider" />
            </Field>
            <Button type="submit" tamano="lg" disabled={!perfil.trim() || !codigoCompleto}>
              <Search className="size-4" /> Verificar
            </Button>
          </div>
        </form>

        <p className="text-center text-xs text-slate-400">
          EmpleoIA Migrante · Herramienta de apoyo a la decisión profesional. Los resultados no constituyen una evaluación
          definitiva de la persona.
        </p>
      </main>
    </div>
  );
}