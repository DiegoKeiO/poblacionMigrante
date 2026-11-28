import { useEffect, useState } from "react";
import { BrainCircuit } from "lucide-react";

const ETAPAS = [
  "Guardando el perfil…",
  "Preparando las variables del modelo…",
  "Ejecutando el modelo en cascada…",
  "Calculando la explicación de factores…",
  "Generando áreas y recomendaciones…",
];

export function OverlayCalculo() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => Math.min(x + 1, ETAPAS.length - 1)), 900);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-white/80 backdrop-blur-sm">
      <div className="flex animate-aparecer flex-col items-center gap-5 text-center">
        <div className="relative grid size-24 place-items-center">
          <span className="absolute inset-0 animate-spin rounded-full border-4 border-brand-100 border-t-brand-700" />
          <BrainCircuit className="size-9 text-brand-700" />
        </div>
        <div>
          <p className="text-lg font-semibold">Calculando predicción</p>
          <p key={i} className="mt-1 animate-aparecer text-sm text-slate-500">
            {ETAPAS[i]}
          </p>
        </div>
        <div className="flex gap-1.5">
          {ETAPAS.map((_, k) => (
            <span key={k} className={`h-1.5 w-6 rounded-full transition-colors ${k <= i ? "bg-brand-700" : "bg-slate-200"}`} />
          ))}
        </div>
      </div>
    </div>
  );
}