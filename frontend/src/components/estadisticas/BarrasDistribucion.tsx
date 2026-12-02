import type { ItemDistribucion } from "@/api/types";
import { cn } from "@/components/ui";

export function BarrasDistribucion({ items, colores, colorPorDefecto = "#2557e6", seleccionado, onSeleccionar, vacio = "Sin datos." }: {
  items: ItemDistribucion[];
  colores?: Record<string, string>;
  colorPorDefecto?: string;
  seleccionado?: string;
  onSeleccionar?: (clave: string) => void;
  vacio?: string;
}) {
  const maximo = Math.max(...items.map((i) => i.cantidad), 0);
  if (maximo === 0) return <p className="py-6 text-center text-sm text-slate-400">{vacio}</p>;

  return (
    <ul className="space-y-2.5">
      {items.map((it) => {
        const color = colores?.[it.clave] ?? colorPorDefecto;
        const activo = seleccionado === it.clave;
        const atenuado = Boolean(seleccionado) && !activo;
        const contenido = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className={cn("truncate font-medium", atenuado ? "text-slate-400" : "text-slate-700")}>{it.etiqueta}</span>
              <span className="shrink-0 tabular-nums text-slate-500">
                <strong className="text-slate-900">{it.cantidad}</strong> · {it.porcentaje.toFixed(1)}%
              </span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full transition-all duration-700"
                style={{ width: `${(it.cantidad / maximo) * 100}%`, backgroundColor: color, opacity: atenuado ? 0.35 : 1 }}
              />
            </div>
          </>
        );
        return (
          <li key={it.clave}>
            {onSeleccionar ? (
              <button
                onClick={() => onSeleccionar(it.clave)}
                className={cn("w-full rounded-lg p-1.5 text-left transition-colors hover:bg-slate-50", activo && "bg-slate-50")}
                title={activo ? "Quitar filtro" : `Filtrar por ${it.etiqueta}`}
              >
                {contenido}
              </button>
            ) : (
              <div className="p-1.5">{contenido}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}