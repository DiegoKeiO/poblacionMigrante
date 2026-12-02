import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "./cn";

export function Paginacion({ page, pageSize, total, onCambiar }: {
  page: number;
  pageSize: number;
  total: number;
  onCambiar: (page: number) => void;
}) {
  const paginas = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const desde = (page - 1) * pageSize + 1;
  const hasta = Math.min(page * pageSize, total);
  const inicio = Math.max(1, Math.min(page - 2, paginas - 4));
  const numeros = Array.from({ length: Math.min(5, paginas) }, (_, i) => inicio + i);

  const boton = "grid h-8 min-w-8 place-items-center rounded-lg px-2 text-sm font-medium transition-colors disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
      <span>
        Mostrando <strong className="text-slate-800">{desde}–{hasta}</strong> de <strong className="text-slate-800">{total}</strong>
      </span>
      <div className="flex items-center gap-1">
        <button className={cn(boton, "hover:bg-slate-100")} onClick={() => onCambiar(page - 1)} disabled={page <= 1} aria-label="Anterior">
          <ChevronLeft className="size-4" />
        </button>
        {numeros.map((n) => (
          <button
            key={n}
            onClick={() => onCambiar(n)}
            className={cn(boton, n === page ? "bg-brand-700 text-white" : "hover:bg-slate-100")}
            aria-current={n === page ? "page" : undefined}
          >
            {n}
          </button>
        ))}
        <button className={cn(boton, "hover:bg-slate-100")} onClick={() => onCambiar(page + 1)} disabled={page >= paginas} aria-label="Siguiente">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}