import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import type { Clase, Factor } from "@/api/types";
import { cn } from "@/components/ui";
import { CLASE_LEGIBLE, claseDeLaEtapa, esDesfavorable, polos, valorFactor } from "../shap";

export function GraficoShap({ factores, etapa, sentido, clase }: {
  factores: Factor[];
  etapa: string;
  sentido: string;
  clase: Clase;
}) {
  const [abierto, setAbierto] = useState<string | null>(null);
  const [ayuda, setAyuda] = useState(false);
  const { positivo, negativo } = polos(etapa, sentido, factores);
  const resultadoEtapa = claseDeLaEtapa(etapa, clase);
  const maximo = Math.max(...factores.map((f) => Math.abs(f.shap)), 1e-6);
  const ordenados = [...factores].sort((a, b) => Math.abs(b.shap) - Math.abs(a.shap));

  const colorDe = (destino: string) => (esDesfavorable(destino) ? "bg-[#C0504D]" : "bg-[#3E8E5A]");
  const textoDe = (destino: string) => (esDesfavorable(destino) ? "text-[#a43f3c]" : "text-[#2f6e45]");

  if (factores.length === 0) return <p className="text-sm text-slate-500">No hay factores disponibles para esta evaluación.</p>;

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <p className="text-xs text-slate-500">{sentido}. Etapa explicada: {etapa === "E1" ? "empleo vs. desempleo" : "empleo formal vs. informal"}.</p>
        <button
          onClick={() => setAyuda((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
        >
          <HelpCircle className="size-3.5" /> ¿Cómo leerlo?
        </button>
      </div>
      {ayuda && (
        <div className="mb-4 animate-aparecer rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
          Cada barra muestra cuánto empujó un dato del perfil la predicción. Las barras a la derecha empujan hacia{" "}
          <strong>{CLASE_LEGIBLE[positivo] ?? positivo}</strong> y las de la izquierda hacia{" "}
          <strong>{CLASE_LEGIBLE[negativo] ?? negativo}</strong>. Mientras más larga, más influyó. Es una explicación del
          modelo, no una relación causal.
        </div>
      )}

      {/* Rótulos de los polos */}
      <div className="mb-2 grid grid-cols-2 text-[11px] font-semibold uppercase tracking-wide">
        <span className={cn("text-left", textoDe(negativo))}>← hacia {CLASE_LEGIBLE[negativo] ?? negativo}</span>
        <span className={cn("text-right", textoDe(positivo))}>hacia {CLASE_LEGIBLE[positivo] ?? positivo} →</span>
      </div>

      <ul className="space-y-2">
        {ordenados.map((f, i) => {
          const ancho = (Math.abs(f.shap) / maximo) * 50; // % de la mitad
          const derecha = f.shap > 0;
          const apoya = f.empuja_hacia === resultadoEtapa;
          const expandido = abierto === f.variable;
          return (
            <li key={f.variable}>
              <button
                onClick={() => setAbierto(expandido ? null : f.variable)}
                className={cn(
                  "w-full rounded-xl border p-3 text-left transition-colors",
                  expandido ? "border-brand-200 bg-brand-50/40" : "border-slate-200 hover:bg-slate-50",
                )}
                aria-expanded={expandido}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{f.nombre}</p>
                    <p className="truncate text-xs text-slate-500">{valorFactor(f)}</p>
                  </div>
                  <span className={cn("flex shrink-0 items-center gap-1 text-xs font-semibold", textoDe(f.empuja_hacia))}>
                    {CLASE_LEGIBLE[f.empuja_hacia] ?? f.empuja_hacia}
                    <ChevronDown className={cn("size-3.5 text-slate-400 transition-transform", expandido && "rotate-180")} />
                  </span>
                </div>

                {/* Barra divergente */}
                <div className="relative mt-2.5 h-2.5 rounded-full bg-slate-100">
                  <span className="absolute inset-y-[-3px] left-1/2 w-px bg-slate-400" />
                  <span
                    className={cn("absolute inset-y-0 rounded-full transition-all duration-700", colorDe(f.empuja_hacia))}
                    style={{
                      width: `${ancho}%`,
                      left: derecha ? "50%" : `${50 - ancho}%`,
                      transitionDelay: `${i * 60}ms`,
                    }}
                  />
                </div>

                {expandido && (
                  <p className="mt-3 animate-aparecer text-xs leading-relaxed text-slate-600">
                    El valor <strong>«{valorFactor(f)}»</strong> empuja la predicción hacia{" "}
                    <strong>{CLASE_LEGIBLE[f.empuja_hacia] ?? f.empuja_hacia}</strong>
                    {apoya ? ", es decir, refuerza el resultado obtenido" : ", es decir, en sentido contrario al resultado obtenido"}.
                    Valor SHAP: {f.shap > 0 ? "+" : ""}
                    {f.shap.toFixed(3)} ({Math.round((Math.abs(f.shap) / maximo) * 100)} % del factor más influyente).
                  </p>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}