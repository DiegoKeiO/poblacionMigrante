import type { Nivel } from "@/api/types";

export const VERDE = "#3E8E5A";
export const AMBAR = "#D9A21B";
export const ROJO = "#C0504D";
export const AZUL = "#1F3A5F";

export const COLOR_CLASE: Record<string, string> = {
  Desempleado: ROJO,
  Empleado_Informal: AMBAR,
  Empleado_Formal: VERDE,
};

export const COLOR_NIVEL_DESEMPLEO: Record<Nivel, string> = { Bajo: VERDE, Medio: AMBAR, Alto: ROJO };
export const COLOR_NIVEL_FORMALIDAD: Record<Nivel, string> = { Bajo: ROJO, Medio: AMBAR, Alto: VERDE };