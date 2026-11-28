import { useCallback, useEffect, useRef, useState } from "react";

export type EstadoAutoguardado = "sin-cambios" | "pendiente" | "guardando" | "guardado" | "error";

export function useAutoguardado(firma: string, habilitado: boolean, guardar: () => Promise<unknown>, espera = 2000) {
  const [estado, setEstado] = useState<EstadoAutoguardado>("sin-cambios");
  const [ultimo, setUltimo] = useState<Date | null>(null);
  const guardadaRef = useRef(firma);
  const enCursoRef = useRef<Promise<unknown> | null>(null);
  const guardarRef = useRef(guardar);
  guardarRef.current = guardar;

  const ejecutar = useCallback(async (f: string) => {
    if (enCursoRef.current) await enCursoRef.current.catch(() => undefined);
    if (f === guardadaRef.current) return;
    setEstado("guardando");
    const promesa = guardarRef.current();
    enCursoRef.current = promesa;
    try {
      await promesa;
      guardadaRef.current = f;
      setUltimo(new Date());
      setEstado("guardado");
    } catch (e) {
      setEstado("error");
      throw e;
    } finally {
      enCursoRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!habilitado) return;
    if (firma === guardadaRef.current) {
      setEstado((e) => (e === "pendiente" ? "guardado" : e));
      return;
    }
    setEstado("pendiente");
    const t = window.setTimeout(() => void ejecutar(firma).catch(() => undefined), espera);
    return () => window.clearTimeout(t);
  }, [firma, habilitado, espera, ejecutar]);

  const marcarGuardado = useCallback((f: string, fecha: Date | null = new Date()) => {
    guardadaRef.current = f;
    setUltimo(fecha);
    setEstado(fecha ? "guardado" : "sin-cambios");
  }, []);

  /** Espera a que termine un guardado en curso, si lo hay. */
  const esperar = useCallback(async () => {
    if (enCursoRef.current) await enCursoRef.current.catch(() => undefined);
  }, []);

  return {
    estado,
    ultimo,
    hayCambios: firma !== guardadaRef.current,
    guardarAhora: () => ejecutar(firma),
    marcarGuardado,
    esperar,
  };
}