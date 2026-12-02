import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ItemDistribucion } from "@/api/types";
import { cn } from "@/components/ui";
import { COLOR_CLASE } from "@/lib/colores";

export function DonaResultado({ items, total, seleccionado, onSeleccionar }: {
  items: ItemDistribucion[];
  total: number;
  seleccionado?: string;
  onSeleccionar?: (clave: string) => void;
}) {
  const datos = items.filter((i) => i.cantidad > 0);
  if (total === 0) return <p className="py-10 text-center text-sm text-slate-400">Aún no hay evaluaciones con estos filtros.</p>;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="relative size-44 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie
              data={datos}
              dataKey="cantidad"
              nameKey="etiqueta"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={2}
              stroke="none"
              onClick={(d) => onSeleccionar?.((d.payload as ItemDistribucion).clave)}
              className={onSeleccionar ? "cursor-pointer" : undefined}
            >
              {datos.map((d) => (
                <Cell key={d.clave} fill={COLOR_CLASE[d.clave]} opacity={seleccionado && seleccionado !== d.clave ? 0.3 : 1} />
              ))}
            </Pie>
            <Tooltip formatter={(v: number, n: string) => [`${v} perfiles`, n]} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-2xl font-extrabold">{total}</p>
            <p className="text-[11px] text-slate-500">perfiles</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-1.5">
        {items.map((i) => (
          <li key={i.clave}>
            <button
              disabled={!onSeleccionar}
              onClick={() => onSeleccionar?.(i.clave)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-sm transition-colors enabled:hover:bg-slate-50",
                seleccionado === i.clave && "bg-slate-50 ring-1 ring-slate-200",
              )}
            >
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ backgroundColor: COLOR_CLASE[i.clave] }} />
                {i.etiqueta}
              </span>
              <span className="tabular-nums text-slate-500">
                <strong className="text-slate-900">{i.cantidad}</strong> · {i.porcentaje.toFixed(1)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}