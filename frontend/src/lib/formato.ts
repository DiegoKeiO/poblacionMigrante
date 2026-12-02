export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-PE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });

export const porcentaje = (fraccion: number, decimales = 0) => `${(fraccion * 100).toFixed(decimales)} %`;

export const numero = (n: number) => String(Number(n.toFixed(2)));

export function tiempoRestante(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "vencido";
  const h = Math.round(ms / 3_600_000);
  if (h < 1) return "en menos de 1 h";
  if (h < 48) return `en ${h} h`;
  return `en ${Math.round(h / 24)} días`;
}

export function primerNombre(nombre: string): string {
  return nombre.split(/\s+/).find((p) => p && !p.endsWith(".")) ?? nombre;
}