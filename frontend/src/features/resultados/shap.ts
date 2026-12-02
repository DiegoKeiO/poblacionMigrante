import type { Clase, Factor } from "@/api/types";
import { numero } from "@/lib/formato";

export const CLASE_LEGIBLE: Record<string, string> = {
  Desempleado: "Desempleo",
  Empleado: "Empleo",
  Empleado_Formal: "Empleo formal",
  Empleado_Informal: "Empleo informal",
};

const PARES: Record<string, [string, string]> = {
  E1: ["Desempleado", "Empleado"],
  E2: ["Empleado_Formal", "Empleado_Informal"],
};

const DESFAVORABLES = new Set(["Desempleado", "Empleado_Informal"]);

export interface Polos {
  positivo: string;
  negativo: string;
}

export function polos(etapa: string, sentido: string, factores: Factor[]): Polos {
  const par = PARES[etapa];
  const delTexto = /hacia\s+([A-Za-z_]+)/.exec(sentido)?.[1];
  const positivo =
    delTexto ?? factores.find((f) => f.shap > 0)?.empuja_hacia ?? par?.[1] ?? "";
  const negativo =
    par?.find((c) => c !== positivo) ?? factores.find((f) => f.shap < 0)?.empuja_hacia ?? "";
  return { positivo, negativo };
}

export const esDesfavorable = (clase: string) => DESFAVORABLES.has(clase);

export function claseDeLaEtapa(etapa: string, clase: Clase): string {
  return etapa === "E1" ? (clase === "Desempleado" ? "Desempleado" : "Empleado") : clase;
}

const UNIDADES: Record<string, string> = {
  edad: "años",
  tiempo_residencia_anios: "años",
  anios_escolaridad_venezuela: "años",
  anios_escolaridad_peru: "años",
  brecha_educativa_anios: "años",
};

export function valorFactor(f: Factor): string {
  if (typeof f.etiqueta === "number") {
    const u = UNIDADES[f.variable];
    return u ? `${numero(f.etiqueta)} ${u}` : numero(f.etiqueta);
  }
  return String(f.etiqueta);
}