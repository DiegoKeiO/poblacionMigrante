import { Moon, Sun } from "lucide-react";
import { cn } from "@/components/ui";
import { useTema } from "@/lib/tema";

export function BotonTema({ className }: { className?: string }) {
  const { tema, alternar } = useTema();
  const oscuro = tema === "oscuro";
  return (
    <button
      type="button"
      onClick={alternar}
      className={cn(
        "grid size-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900",
        className,
      )}
      title={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {oscuro ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}