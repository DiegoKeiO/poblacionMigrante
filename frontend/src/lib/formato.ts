export const fechaHora = (iso: string) =>
  new Date(iso).toLocaleString("es-PE", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" });

export const porcentaje = (fraccion: number, decimales = 0) => `${(fraccion * 100).toFixed(decimales)} %`;

export const numero = (n: number) => String(Number(n.toFixed(2)));