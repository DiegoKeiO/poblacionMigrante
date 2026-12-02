import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const etiquetaMes = (m: string) => {
  const [a, mm] = m.split("-");
  return `${MESES[Number(mm) - 1]} ${a.slice(2)}`;
};

export function GraficoActividad({ datos }: { datos: { mes: string; cantidad: number }[] }) {
  const filas = datos.map((d) => ({ ...d, etiqueta: etiquetaMes(d.mes) }));
  return (
    <div className="h-56">
      <ResponsiveContainer>
        <AreaChart data={filas} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="relleno" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2557e6" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#2557e6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} tickLine={false} axisLine={false} />
          <Tooltip formatter={(v: number) => [`${v} evaluaciones`, ""]} labelStyle={{ fontWeight: 600 }} />
          <Area type="monotone" dataKey="cantidad" stroke="#1d4ed8" strokeWidth={2} fill="url(#relleno)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}