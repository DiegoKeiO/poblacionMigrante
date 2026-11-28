import type { ReactNode } from "react";
import { BrainCircuit, ListChecks, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";

const puntos = [
  { icono: BrainCircuit, titulo: "Predicción explicable", texto: "Cada resultado muestra qué factores lo empujan y en qué sentido." },
  { icono: ListChecks, titulo: "Plan de acción", texto: "Áreas de empleo sugeridas y recomendaciones de orientación." },
  { icono: ShieldCheck, titulo: "Privacidad", texto: "Perfiles con código anónimo, conforme a la Ley N.° 29733." },
];

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-full lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-night p-12 text-white lg:flex lg:flex-col lg:justify-between">
        {/* halos decorativos */}
        <div className="pointer-events-none absolute -left-32 -top-32 size-96 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 size-[28rem] rounded-full bg-emerald-500/10 blur-3xl" />

        <Logo claro />

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Diagnóstico de empleabilidad para población migrante
          </h1>
          <p className="mt-4 text-slate-300">
            Herramienta de apoyo para especialistas de ONG: registra el perfil, obtiene una predicción
            explicada y orienta la derivación.
          </p>
          <ul className="mt-10 space-y-5">
            {puntos.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icono className="size-5 text-brand-100" />
                </span>
                <div>
                  <p className="font-semibold">{titulo}</p>
                  <p className="text-sm text-slate-400">{texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Apoyo a la decisión profesional · no reemplaza el criterio del especialista.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-slate-100 p-6 lg:bg-white">
        <div className="w-full max-w-md animate-aparecer">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}