import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, FilePen, Search, Trash2 } from "lucide-react";
import { ApiError } from "@/api/client";
import { perfilesApi } from "@/api/perfiles.api";
import type { Perfil } from "@/api/types";
import { Alert, Button, Cargando, Input, Modal, Paginacion } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import { fechaHora } from "@/lib/formato";

const BASICOS = ["sexo", "edad", "estado_civil", "nacionalidad", "nivel_educ_venezuela", "nivel_educ_peru", "tipo_permiso_migratorio", "tiempo_residencia_anios"];
const avance = (p: Perfil) => BASICOS.filter((c) => p.datos[c] !== null && p.datos[c] !== undefined).length;

export function ListaBorradores() {
  const queryClient = useQueryClient();
  const [texto, setTexto] = useState("");
  const q = useDebounce(texto.trim());
  const [page, setPage] = useState(1);
  const [aEliminar, setAEliminar] = useState<Perfil | null>(null);

  const lista = useQuery({
    queryKey: ["perfiles", "borrador", q, page],
    queryFn: () => perfilesApi.listar({ estado: "borrador", q: q || undefined, page, page_size: 10 }),
    placeholderData: (prev) => prev,
  });

  const eliminar = useMutation({
    mutationFn: (id: string) => perfilesApi.eliminar(id),
    onSuccess: () => {
      setAEliminar(null);
      void queryClient.invalidateQueries({ queryKey: ["perfiles"] });
      void queryClient.invalidateQueries({ queryKey: ["estadisticas"] });
    },
  });

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setPage(1);
          }}
          placeholder="Buscar código MIG-…"
          className="h-10 pl-9"
        />
      </div>

      {lista.isLoading ? (
        <Cargando texto="Cargando borradores…" />
      ) : lista.isError ? (
        <Alert tono="error">{lista.error instanceof ApiError ? lista.error.message : "No se pudieron cargar los borradores."}</Alert>
      ) : lista.data && lista.data.items.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">{q ? "Ningún borrador coincide con la búsqueda." : "No tiene borradores pendientes."}</p>
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-2">
            {lista.data?.items.map((p) => {
              const n = avance(p);
              return (
                <li key={p.id} className="animate-aparecer rounded-xl border border-slate-200 p-4 transition hover:border-slate-300 hover:shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-lg bg-amber-50 text-amber-700">
                        <FilePen className="size-4" />
                      </span>
                      <div>
                        <p className="font-mono text-sm font-semibold">{p.codigo_identificador}</p>
                        <p className="text-xs text-slate-500">Actualizado {fechaHora(p.fecha_actualizacion)}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setAEliminar(p)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Eliminar borrador"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                      <div className="h-1.5 rounded-full bg-amber-500 transition-all" style={{ width: `${(n / BASICOS.length) * 100}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-slate-500">
                      {n}/{BASICOS.length} datos
                    </span>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <Link to={`/perfiles/${p.id}/editar`}>
                      <Button tamano="sm" variante="secundario">
                        Continuar <ArrowRight className="size-3.5" />
                      </Button>
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
          {lista.data && <Paginacion page={page} pageSize={10} total={lista.data.total} onCambiar={setPage} />}
        </>
      )}

      <Modal
        abierto={Boolean(aEliminar)}
        onCerrar={() => setAEliminar(null)}
        titulo="¿Eliminar este borrador?"
        acciones={
          <>
            <Button variante="secundario" onClick={() => setAEliminar(null)}>
              Cancelar
            </Button>
            <Button variante="peligro" cargando={eliminar.isPending} onClick={() => aEliminar && eliminar.mutate(aEliminar.id)}>
              Eliminar
            </Button>
          </>
        }
      >
        Se borrará el perfil {aEliminar?.codigo_identificador} y sus datos. Esta acción no se puede deshacer.
        {eliminar.isError && (
          <Alert tono="error" className="mt-3">
            {eliminar.error instanceof ApiError ? eliminar.error.message : "No se pudo eliminar."}
          </Alert>
        )}
      </Modal>
    </div>
  );
}