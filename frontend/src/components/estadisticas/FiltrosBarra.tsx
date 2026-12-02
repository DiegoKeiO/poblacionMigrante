import { useEffect, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import type { FiltrosHistorial, ItemDistribucion } from "@/api/types";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";

export interface OpcionesFiltro {
  resultado: ItemDistribucion[];
  sexo: ItemDistribucion[];
  nacionalidad: ItemDistribucion[];
}


export function FiltrosBarra({ filtros, opciones, onCambiar, onLimpiar, activos, error, busqueda = true, extra }: {
  filtros: FiltrosHistorial;
  opciones?: OpcionesFiltro;
  onCambiar: (c: Partial<FiltrosHistorial>) => void;
  onLimpiar: () => void;
  activos: number;
  error?: string | null;
  busqueda?: boolean;
  extra?: ReactNode;
}) {
  const [texto, setTexto] = useState(filtros.q ?? "");
  const textoDebounced = useDebounce(texto);
  useEffect(() => setTexto(filtros.q ?? ""), [filtros.q]);
  useEffect(() => {
    if ((textoDebounced || undefined) !== (filtros.q || undefined)) onCambiar({ q: textoDebounced.trim() || undefined });
  }, [textoDebounced]);

  const select = (campo: keyof FiltrosHistorial, etiqueta: string, items: ItemDistribucion[] = []) => (
    <Field label={etiqueta} htmlFor={`f-${campo}`}>
      <Select id={`f-${campo}`} value={filtros[campo] ?? ""} onChange={(e) => onCambiar({ [campo]: e.target.value || undefined })} className="h-10">
        <option value="">Todos</option>
        {items.map((o) => (
          <option key={o.clave} value={o.clave}>
            {o.etiqueta}
          </option>
        ))}
      </Select>
    </Field>
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-[1.4fr_repeat(5,1fr)_auto] lg:items-end">
        {busqueda && (
          <Field label="Buscar código" htmlFor="f-q" className="col-span-2 md:col-span-3 lg:col-span-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input id="f-q" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="MIG-…" className="h-10 pl-9" maxLength={30} />
            </div>
          </Field>
        )}
        <Field label="Desde" htmlFor="f-desde">
          <Input id="f-desde" type="date" value={filtros.fecha_desde ?? ""} onChange={(e) => onCambiar({ fecha_desde: e.target.value || undefined })} className="h-10" invalido={Boolean(error)} />
        </Field>
        <Field label="Hasta" htmlFor="f-hasta">
          <Input id="f-hasta" type="date" value={filtros.fecha_hasta ?? ""} onChange={(e) => onCambiar({ fecha_hasta: e.target.value || undefined })} className="h-10" invalido={Boolean(error)} />
        </Field>
        {select("resultado", "Resultado", opciones?.resultado)}
        {select("sexo", "Sexo", opciones?.sexo)}
        {select("nacionalidad", "Nacionalidad", opciones?.nacionalidad)}
        <Button variante="fantasma" onClick={onLimpiar} disabled={activos === 0} className="h-10">
          <X className="size-4" /> Limpiar{activos ? ` (${activos})` : ""}
        </Button>
      </div>
      {extra}
      {error && <Alert tono="aviso">{error} Ese filtro no se aplicó.</Alert>}
    </div>
  );
}