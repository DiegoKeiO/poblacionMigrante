import { Link } from "react-router-dom";
import { Button } from "@/components/ui";

export function NoEncontrado() {
  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-6xl font-extrabold text-brand-700">404</p>
      <h1 className="text-xl font-bold">Página no encontrada</h1>
      <Link to="/">
        <Button variante="secundario">Volver al inicio</Button>
      </Link>
    </div>
  );
}