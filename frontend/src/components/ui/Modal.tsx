import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({ abierto, onCerrar, titulo, children, acciones }: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: ReactNode;
  children?: ReactNode;
  acciones?: ReactNode;
}) {
  useEffect(() => {
    if (!abierto) return;
    const alPresionar = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [abierto, onCerrar]);

  if (!abierto) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={onCerrar}>
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md animate-aparecer rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-lg font-semibold">{titulo}</h3>
          <button onClick={onCerrar} className="text-slate-400 hover:text-slate-700" aria-label="Cerrar">
            <X className="size-5" />
          </button>
        </div>
        {children && <div className="mt-2 text-sm text-slate-600">{children}</div>}
        {acciones && <div className="mt-6 flex justify-end gap-2">{acciones}</div>}
      </div>
    </div>
  );
}