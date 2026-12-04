import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "./cn";
import { Spinner } from "./Spinner";

type Variante = "primario" | "secundario" | "fantasma" | "peligro" | "peligroSuave" | "claro";
type Tamano = "sm" | "md" | "lg";

const variantes: Record<Variante, string> = {
  primario: "bg-brand-700 text-white hover:bg-brand-800 shadow-sm shadow-brand-700/20",
  secundario: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 hover:border-slate-400",
  fantasma: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  peligro: "bg-red-600 text-white hover:bg-red-500 shadow-sm shadow-red-600/20",
  peligroSuave: "bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-600 hover:text-white hover:ring-red-600",
  claro: "bg-white text-ink hover:bg-slate-100",
};

const tamanos: Record<Tamano, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-sm gap-2",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamano?: Tamano;
  cargando?: boolean;
  bloque?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variante = "primario", tamano = "md", cargando, bloque, className, children, disabled, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || cargando}
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
        "active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100",
        variantes[variante],
        tamanos[tamano],
        bloque && "w-full",
        className,
      )}
      {...rest}
    >
      {cargando && <Spinner />}
      {children}
    </button>
  );
});