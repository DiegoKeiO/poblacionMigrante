import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ItemDistribucion } from "@/api/types";

export function GraficoEdad({ items }: { items: ItemDistribucion[] }) {
  return (
    <div className="h-52">
      <ResponsiveContainer>
        <BarChart data={items} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: "#f1f5f9" }}
            formatter={(v: number, _n, p) => [`${v} perfiles (${(p.payload as ItemDistribucion).porcentaje.toFixed(1)}%)`, "Edad"]}
          />
          <Bar dataKey="cantidad" fill="#2557e6" radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}