import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "./cn";

const baseControl =
  "w-full h-11 rounded-xl border bg-white px-3.5 text-sm text-slate-900 transition-colors " +
  "placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500";

const estado = (error?: boolean) =>
  error
    ? "border-red-400 bg-red-50/40 focus:border-red-500 focus:ring-red-100"
    : "border-slate-300 focus:border-brand-600 focus:ring-brand-100";

interface FieldProps {
  label: string;
  htmlFor?: string;
  requerido?: boolean;
  error?: string;
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Field({ label, htmlFor, requerido, error, ayuda, children, className }: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-semibold text-slate-700">
        {label}
        {requerido && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs font-medium text-red-600">{error}</p>
      ) : ayuda ? (
        <p className="text-xs text-slate-500">{ayuda}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalido?: boolean }>(
  function Input({ className, invalido, ...rest }, ref) {
    return <input ref={ref} aria-invalid={invalido} className={cn(baseControl, estado(invalido), className)} {...rest} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalido?: boolean }>(
  function Select({ className, invalido, children, ...rest }, ref) {
    return (
      <select ref={ref} aria-invalid={invalido} className={cn(baseControl, estado(invalido), "pr-9", className)} {...rest}>
        {children}
      </select>
    );
  },
);