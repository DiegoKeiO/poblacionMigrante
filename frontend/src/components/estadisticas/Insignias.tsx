import type { Nivel } from "@/api/types";
import { COLOR_CLASE, COLOR_NIVEL_DESEMPLEO, COLOR_NIVEL_FORMALIDAD } from "@/lib/colores";

function Pastilla({ color, texto }: { color: string; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: `${color}1a`, color }}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: color }} />
      {texto}
    </span>
  );
}

export const InsigniaClase = ({ clase, texto }: { clase: string; texto: string }) => (
  <Pastilla color={COLOR_CLASE[clase] ?? "#64748b"} texto={texto} />
);

export const InsigniaNivel = ({ tipo, nivel }: { tipo: "desempleo" | "formalidad"; nivel: Nivel }) => (
  <Pastilla color={(tipo === "desempleo" ? COLOR_NIVEL_DESEMPLEO : COLOR_NIVEL_FORMALIDAD)[nivel] ?? "#64748b"} texto={nivel} />
);