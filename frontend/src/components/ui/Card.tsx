import type { ReactNode } from "react";
import { cn } from "./cn";

export function Card({ titulo, subtitulo, acciones, children, className }: {
  titulo?: ReactNode;
  subtitulo?: ReactNode;
  acciones?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("animate-aparecer rounded-2xl border border-slate-200 bg-white p-6 shadow-sm", className)}>
      {(titulo || acciones) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {titulo && <h2 className="text-lg font-semibold text-slate-900">{titulo}</h2>}
            {subtitulo && <p className="mt-0.5 text-sm text-slate-500">{subtitulo}</p>}
          </div>
          {acciones}
        </header>
      )}
      {children}
    </section>
  );
}