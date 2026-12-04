import { useCallback, useEffect, useState } from "react";

export type Tema = "claro" | "oscuro";
const CLAVE = "empleoia.tema";

function temaActual(): Tema {
  return document.documentElement.classList.contains("dark") ? "oscuro" : "claro";
}

export function useTema() {
  const [tema, setTema] = useState<Tema>(temaActual);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", tema === "oscuro");
    try {
      localStorage.setItem(CLAVE, tema);
    } catch {
    }
  }, [tema]);

  const alternar = useCallback(() => setTema((t) => (t === "oscuro" ? "claro" : "oscuro")), []);
  return { tema, alternar };
}