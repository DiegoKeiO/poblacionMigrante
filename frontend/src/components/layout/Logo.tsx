import { Sprout } from "lucide-react";
import { cn } from "@/components/ui";

export function Logo({ claro, subtitulo }: { claro?: boolean; subtitulo?: string }) {
  return (
    <div className="relative flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 shadow-md shadow-brand-700/30">
        <Sprout className="size-5 text-white" />
      </span>
      <div className="leading-tight">
        <p className={cn("text-base font-bold", claro ? "text-white" : "text-slate-900")}>EmpleoIA Migrante</p>
        <p className={cn("text-xs", claro ? "text-slate-400" : "text-slate-500")}>
          {subtitulo ?? "Apoyo al diagnóstico de empleabilidad"}
        </p>
      </div>
    </div>
  );
}