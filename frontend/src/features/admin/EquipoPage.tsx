import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, KeyRound, Link2, RotateCcw, Search, ShieldCheck, UserPlus, Users } from "lucide-react";
import { ApiError } from "@/api/client";
import { equipoApi } from "@/api/equipo.api";
import type { EnlaceGenerado, EstadoMiembro, Miembro } from "@/api/types";
import { Alert, Badge, Button, Card, Cargando, cn, Input, Modal, type TonoBadge } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthContext";
import { fechaCorta, tiempoRestante } from "@/lib/formato";
import { ModalEnlace } from "./components/ModalEnlace";
import { ModalInvitar } from "./components/ModalInvitar";

const ESTADO: Record<EstadoMiembro, { texto: string; tono: TonoBadge }> = {
  activo: { texto: "Activo", tono: "verde" },
  pendiente: { texto: "Invitación pendiente", tono: "ambar" },
  invitacion_vencida: { texto: "Invitación vencida", tono: "rojo" },
  desactivado: { texto: "Desactivado", tono: "gris" },
};

type Accion = { tipo: "desactivar" | "reactivar"; miembro: Miembro };

export default function EquipoPage() {
  const { usuario } = useAuth();
  const queryClient = useQueryClient();
  const equipo = useQuery({ queryKey: ["equipo"], queryFn: equipoApi.listar });

  const [buscar, setBuscar] = useState("");
  const [filtro, setFiltro] = useState<EstadoMiembro | "todos">("todos");
  const [invitando, setInvitando] = useState(false);
  const [enlace, setEnlace] = useState<EnlaceGenerado | null>(null);
  const [accion, setAccion] = useState<Accion | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refrescar = () => {
    void queryClient.invalidateQueries({ queryKey: ["equipo"] });
    void queryClient.invalidateQueries({ queryKey: ["estadisticas", "admin"] });
  };

  const generar = useMutation({
    mutationFn: (id: string) => equipoApi.generarEnlace(id),
    onSuccess: (e) => {
      setEnlace(e);
      refrescar();
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : "No se pudo generar el enlace."),
  });

  const cambiar = useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) => equipoApi.cambiarEstado(id, activo),
    onSuccess: () => {
      setAccion(null);
      refrescar();
    },
    onError: (e) => {
      setAccion(null);
      setError(e instanceof ApiError ? e.message : "No se pudo cambiar el estado.");
    },
  });

  const miembros = equipo.data ?? [];
  const conteo = useMemo(() => {
    const c: Record<string, number> = { todos: miembros.length };
    for (const m of miembros) c[m.estado] = (c[m.estado] ?? 0) + 1;
    return c;
  }, [miembros]);

  const visibles = miembros.filter(
    (m) =>
      (filtro === "todos" || m.estado === filtro) &&
      `${m.nombre_completo} ${m.correo}`.toLowerCase().includes(buscar.trim().toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Equipo</h1>
          <p className="mt-1 text-sm text-slate-500">
            Trabajadores de {usuario?.institucion?.nombre ?? "su institución"}. Solo usted puede invitar, restablecer contraseñas y desactivar cuentas.
          </p>
        </div>
        <Button onClick={() => setInvitando(true)}>
          <UserPlus className="size-4" /> Invitar trabajador(a)
        </Button>
      </div>

      {error && (
        <Alert tono="error" accion={<button onClick={() => setError(null)} className="text-xs font-semibold underline">Cerrar</button>}>
          {error}
        </Alert>
      )}

      <Card className="p-0 sm:p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 sm:px-6">
          <div className="flex flex-wrap gap-1.5">
            {(["todos", "activo", "pendiente", "invitacion_vencida", "desactivado"] as const).map((e) => (
              <button
                key={e}
                onClick={() => setFiltro(e)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                  filtro === e ? "border-brand-600 bg-brand-700 text-white" : "border-slate-300 text-slate-600 hover:bg-slate-50",
                )}
              >
                {e === "todos" ? "Todos" : ESTADO[e].texto} ({conteo[e] ?? 0})
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <Input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar nombre o correo" className="h-9 pl-9" />
          </div>
        </div>

        {equipo.isLoading ? (
          <Cargando texto="Cargando equipo…" />
        ) : equipo.isError ? (
          <Alert tono="error" className="m-6">{equipo.error instanceof ApiError ? equipo.error.message : "No se pudo cargar el equipo."}</Alert>
        ) : visibles.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <Users className="size-6" />
            </span>
            <p className="font-semibold">{miembros.length ? "Nadie coincide con la búsqueda" : "Aún no hay trabajadores"}</p>
            {!miembros.length && <p className="text-sm text-slate-500">Invite a la primera persona de su equipo.</p>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-3">Trabajador(a)</th>
                  <th className="px-3 py-3">Estado</th>
                  <th className="px-3 py-3 text-center">Perfiles</th>
                  <th className="px-3 py-3">Alta</th>
                  <th className="px-6 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((m) => {
                  const pendiente = m.estado === "pendiente" || m.estado === "invitacion_vencida";
                  const generando = generar.isPending && generar.variables === m.id;
                  return (
                    <tr key={m.id} className={cn("transition-colors hover:bg-slate-50", m.estado === "desactivado" && "opacity-60")}>
                      <td className="px-6 py-3">
                        <p className="font-semibold text-slate-900">{m.nombre_completo}</p>
                        <p className="text-xs text-slate-500">{m.correo}</p>
                      </td>
                      <td className="px-3 py-3">
                        <Badge tono={ESTADO[m.estado].tono}>{ESTADO[m.estado].texto}</Badge>
                        {m.enlace_expira && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            {m.enlace_tipo === "invitacion" ? "Invitación" : "Enlace de contraseña"} vence {tiempoRestante(m.enlace_expira)}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center tabular-nums">{m.perfiles_registrados}</td>
                      <td className="whitespace-nowrap px-3 py-3 text-slate-600">{fechaCorta(m.fecha_creacion)}</td>
                      <td className="px-6 py-3">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {m.estado !== "desactivado" && (
                            <Button tamano="sm" variante="secundario" cargando={generando} onClick={() => generar.mutate(m.id)}>
                              {!generando && (pendiente ? <Link2 className="size-3.5" /> : <KeyRound className="size-3.5" />)}
                              {pendiente ? "Nuevo enlace de invitación" : "Restablecer contraseña"}
                            </Button>
                          )}
                          {m.estado === "desactivado" ? (
                            <Button tamano="sm" variante="secundario" onClick={() => setAccion({ tipo: "reactivar", miembro: m })}>
                              <RotateCcw className="size-3.5" /> Reactivar
                            </Button>
                          ) : (
                            <Button tamano="sm" variante="peligroSuave" onClick={() => setAccion({ tipo: "desactivar", miembro: m })}>
                              <Ban className="size-3.5" /> {pendiente ? "Cancelar invitación" : "Desactivar"}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="flex gap-3 rounded-2xl border border-dashed border-slate-300 p-4 text-xs text-slate-500">
        <ShieldCheck className="size-4 shrink-0 text-slate-400" />
        <p>
          Los enlaces sirven una sola vez y vencen (invitación: 72 h; contraseña: 24 h). El sistema solo guarda su huella
          cifrada, por eso no se pueden volver a mostrar. Al desactivar una cuenta, la sesión de esa persona se cierra de
          inmediato; sus perfiles y evaluaciones se conservan en las estadísticas de la institución.
        </p>
      </div>

      <ModalInvitar
        abierto={invitando}
        onCerrar={() => setInvitando(false)}
        onInvitado={(e) => {
          setInvitando(false);
          setEnlace(e);
          refrescar();
        }}
      />
      <ModalEnlace enlace={enlace} institucion={usuario?.institucion?.nombre} onCerrar={() => setEnlace(null)} />

      <Modal
        abierto={Boolean(accion)}
        onCerrar={() => setAccion(null)}
        titulo={
          accion?.tipo === "reactivar"
            ? `¿Reactivar a ${accion.miembro.nombre_completo}?`
            : accion?.miembro.estado === "activo"
              ? `¿Desactivar a ${accion?.miembro.nombre_completo}?`
              : `¿Cancelar la invitación de ${accion?.miembro.nombre_completo}?`
        }
        acciones={
          <>
            <Button variante="secundario" onClick={() => setAccion(null)}>
              Volver
            </Button>
            <Button
              variante={accion?.tipo === "reactivar" ? "primario" : "peligro"}
              cargando={cambiar.isPending}
              onClick={() => accion && cambiar.mutate({ id: accion.miembro.id, activo: accion.tipo === "reactivar" })}
            >
              {accion?.tipo === "reactivar" ? "Reactivar" : "Confirmar"}
            </Button>
          </>
        }
      >
        {accion?.tipo === "reactivar"
          ? "Podrá volver a iniciar sesión con su contraseña anterior."
          : accion?.miembro.estado === "activo"
            ? "No podrá iniciar sesión y su sesión actual se cerrará. Sus perfiles y evaluaciones se conservan. Puede reactivarla después."
            : "El enlace enviado dejará de funcionar."}
      </Modal>
    </div>
  );
}