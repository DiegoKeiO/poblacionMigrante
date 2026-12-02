import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import type { Clase, FiltrosHistorial } from "@/api/types";

const CLAVES = ["fecha_desde", "fecha_hasta", "resultado", "sexo", "nacionalidad", "q", "trabajador_id"] as const;

export function useFiltrosUrl() {
  const [params, setParams] = useSearchParams();

  const filtros = useMemo<FiltrosHistorial>(() => {
    const f: FiltrosHistorial = {};
    for (const k of CLAVES) {
      const v = params.get(k);
      if (v) (f as Record<string, string>)[k] = v;
    }
    if (f.resultado) f.resultado = f.resultado as Clase;
    return f;
  }, [params]);

  const page = Math.max(1, Number(params.get("page")) || 1);

  const cambiar = useCallback(
    (cambios: Partial<FiltrosHistorial>) =>
      setParams(
        (prev) => {
          const sig = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(cambios)) {
            if (v) sig.set(k, String(v));
            else sig.delete(k);
          }
          sig.delete("page");
          return sig;
        },
        { replace: true },
      ),
    [setParams],
  );

  const irAPagina = useCallback(
    (n: number) =>
      setParams((prev) => {
        const sig = new URLSearchParams(prev);
        if (n <= 1) sig.delete("page");
        else sig.set("page", String(n));
        return sig;
      }),
    [setParams],
  );

  const limpiar = useCallback(
    () =>
      setParams(
        (prev) => {
          const sig = new URLSearchParams();
          const tab = prev.get("tab");
          if (tab) sig.set("tab", tab);
          return sig;
        },
        { replace: true },
      ),
    [setParams],
  );

  const activos = CLAVES.filter((k) => filtros[k]).length;
  return { filtros, page, cambiar, irAPagina, limpiar, activos, params, setParams };
}

export function filtrosValidos(f: FiltrosHistorial): { filtros: FiltrosHistorial; error: string | null } {
  if (f.fecha_desde && f.fecha_hasta && f.fecha_desde > f.fecha_hasta) {
    const { fecha_desde: _d, fecha_hasta: _h, ...resto } = f;
    return { filtros: resto, error: "La fecha «desde» no puede ser posterior a la fecha «hasta»." };
  }
  return { filtros: f, error: null };
}