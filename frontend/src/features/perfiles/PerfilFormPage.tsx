import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BrainCircuit, Pencil, Save, ShieldCheck, Trash2 } from "lucide-react";
import { ApiError } from "@/api/client";
import { perfilesApi } from "@/api/perfiles.api";
import { prediccionesApi } from "@/api/predicciones.api";
import type { Catalogos, CampoCategorico, Perfil } from "@/api/types";
import { Alert, Button, Card, Cargando, cn, Field, Input, Modal, Select } from "@/components/ui";
import { EstadoGuardado } from "./components/EstadoGuardado";
import { OpcionesChips } from "./components/OpcionesChips";
import { OverlayCalculo } from "./components/OverlayCalculo";
import { ResumenPerfil } from "./components/ResumenPerfil";
import { Stepper } from "./components/Stepper";
import { useAutoguardado } from "./hooks/useAutoguardado";
import {
  CONDICIONES_LABORALES,
  ETIQUETA_CAMPO,
  FORM_VACIO,
  NO_ESPECIFICADO,
  PASOS,
  aPayload,
  aplicarCambio,
  campoVisible,
  camposRequeridos,
  desdePerfil,
  erroresCompletos,
  erroresFormato,
  firmaDe,
  tieneDatos,
  valorLegible,
  type CampoForm,
  type FormPerfil,
} from "./schema";

const mensaje = (e: unknown, porDefecto: string) => (e instanceof ApiError ? e.message : porDefecto);

const COMO_CHIPS: CampoCategorico[] = ["sexo", "estado_civil", "nacionalidad", "obtuvo_titulo", "homologo_titulo_peru"];

const AYUDA: Partial<Record<CampoForm, string>> = {
  nivel_educ_venezuela: "Último nivel alcanzado antes de llegar al Perú.",
  nivel_educ_peru: "Si no estudió en el Perú, elija «No ha estudiado en el Perú».",
  obtuvo_titulo: "Se pregunta para técnico superior completo, universitario completo o posgrado.",
  homologo_titulo_peru: "Reconocimiento o revalidación del título ante SUNEDU u otra entidad.",
  tiempo_residencia_anios: "Puede usar decimales: 1.5 = un año y medio.",
  condicion_laboral_actual: "Opcional. No la usa el modelo; sirve para el seguimiento del caso.",
};

export default function PerfilFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const catalogos = useQuery({ queryKey: ["catalogos"], queryFn: perfilesApi.catalogos, staleTime: Infinity });

  const [form, setForm] = useState<FormPerfil>(FORM_VACIO);
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [paso, setPaso] = useState(0);
  const [cargandoPerfil, setCargandoPerfil] = useState(Boolean(id));
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [calculando, setCalculando] = useState(false);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [guardandoManual, setGuardandoManual] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const perfilIdRef = useRef<string | undefined>(undefined);

  const esCompleto = perfil?.estado_formulario === "completo";
  const formato = useMemo(() => erroresFormato(form), [form]);
  const firmaActual = useMemo(() => firmaDe(form), [form]);

  const guardar = useCallback(
    async (completar: boolean) => {
      const payload = aPayload(form, completar);
      const existente = perfilIdRef.current;
      const p = existente ? await perfilesApi.actualizar(existente, payload) : await perfilesApi.crear(payload);
      perfilIdRef.current = p.id;
      setPerfil(p);
      void queryClient.invalidateQueries({ queryKey: ["perfiles"] });
      if (!existente) navigate(`/perfiles/${p.id}/editar`, { replace: true });
      return p;
    },
    [form, navigate, queryClient],
  );

  const autoguardadoActivo =
    !esCompleto &&
    !calculando &&
    !cargandoPerfil &&
    form.consentimiento_datos &&
    tieneDatos(form) &&
    Object.keys(formato).length === 0;

  const auto = useAutoguardado(firmaActual, autoguardadoActivo, () => guardar(false));
  const { marcarGuardado } = auto;

  useEffect(() => {
    if (id === perfilIdRef.current) return;
    setMostrarErrores(false);
    setErrorAccion(null);
    setErrorCarga(null);

    if (!id) {
      perfilIdRef.current = undefined;
      setPerfil(null);
      setForm(FORM_VACIO);
      setPaso(0);
      marcarGuardado(firmaDe(FORM_VACIO), null);
      return;
    }

    perfilIdRef.current = id;
    setCargandoPerfil(true);
    perfilesApi
      .obtener(id)
      .then((p) => {
        const f = desdePerfil(p);
        setPerfil(p);
        setForm(f);
        setPaso(p.estado_formulario === "completo" ? 3 : 0);
        marcarGuardado(firmaDe(f), new Date(p.fecha_actualizacion));
      })
      .catch((e) => setErrorCarga(mensaje(e, "No se pudo cargar el perfil.")))
      .finally(() => setCargandoPerfil(false));
  }, [id, marcarGuardado]);

  const riesgoDePerder = auto.hayCambios && tieneDatos(form);
  useEffect(() => {
    if (!riesgoDePerder) return;
    const alSalir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", alSalir);
    return () => window.removeEventListener("beforeunload", alSalir);
  }, [riesgoDePerder]);

  if (catalogos.isLoading || cargandoPerfil) return <Cargando texto="Cargando formulario…" />;
  if (catalogos.isError || errorCarga)
    return (
      <Alert tono="error" titulo="No se pudo abrir el formulario.">
        {errorCarga ?? mensaje(catalogos.error, "Error al cargar los catálogos.")}{" "}
        <Link to="/casos" className="font-semibold underline">Volver a mis casos</Link>
      </Alert>
    );

  const cat = catalogos.data as Catalogos;
  const completos = erroresCompletos(form, cat);
  const errores = mostrarErrores ? completos : formato;
  const requeridos = camposRequeridos(form, cat);
  const llenos = requeridos.filter((c) => form[c].trim() !== "" && !formato[c]).length;

  const setCampo = (campo: CampoForm, valor: string) => setForm((f) => aplicarCambio(f, campo, valor, cat));

  const estadoPasos = PASOS.map((p, i) => {
    const visibles = p.campos.filter((c) => c !== "condicion_laboral_actual" && campoVisible(c, form, cat));
    const completo =
      i === 3 ? Object.keys(completos).length === 0 && form.consentimiento_datos : visibles.every((c) => !completos[c]);
    return {
      titulo: p.titulo,
      descripcion: p.descripcion,
      completo,
      conErrores: p.campos.some((c) => errores[c]) || (i === 3 && mostrarErrores && !form.consentimiento_datos),
    };
  });

  async function calcular() {
    setErrorAccion(null);
    if (Object.keys(completos).length > 0 || !form.consentimiento_datos) {
      setMostrarErrores(true);
      const conError = PASOS.findIndex((p) => p.campos.some((c) => completos[c]));
      setPaso(conError >= 0 ? conError : 3);
      return;
    }
    setCalculando(true);
    try {
      await auto.esperar();
      const p = await guardar(true);
      marcarGuardado(firmaActual);
      const pred = await prediccionesApi.ejecutar(p.id);
      queryClient.setQueryData(["prediccion", pred.id], pred);
      for (const k of ["historial", "estadisticas", "predicciones-perfil", "perfil"]) void queryClient.invalidateQueries({ queryKey: [k] });
      navigate(`/resultados/${pred.id}`);
    } catch (e) {
      setErrorAccion(mensaje(e, "No se pudo calcular la predicción."));
      setCalculando(false);
    }
  }

  async function guardarManual() {
    setErrorAccion(null);
    if (esCompleto) {
      if (Object.keys(completos).length > 0) {
        setMostrarErrores(true);
        return;
      }
      setGuardandoManual(true);
      try {
        await guardar(true);
        marcarGuardado(firmaActual);
      } catch (e) {
        setErrorAccion(mensaje(e, "No se pudieron guardar los cambios."));
      } finally {
        setGuardandoManual(false);
      }
      return;
    }
    if (!form.consentimiento_datos) return setErrorAccion("Marque el consentimiento informado antes de guardar.");
    try {
      await auto.guardarAhora();
    } catch (e) {
      setErrorAccion(mensaje(e, "No se pudo guardar el borrador."));
    }
  }

  async function eliminar() {
    if (!perfil) return;
    setEliminando(true);
    try {
      await perfilesApi.eliminar(perfil.id);
      void queryClient.invalidateQueries({ queryKey: ["perfiles"] });
      void queryClient.invalidateQueries({ queryKey: ["estadisticas"] });
      marcarGuardado(firmaActual);
      navigate("/casos", { replace: true });
    } catch (e) {
      setErrorAccion(mensaje(e, "No se pudo eliminar el borrador."));
      setConfirmarEliminar(false);
      setEliminando(false);
    }
  }

  function renderCampo(campo: CampoForm): ReactNode {
    if (!campoVisible(campo, form, cat)) return null;
    const error = errores[campo];
    const requerido = campo !== "condicion_laboral_actual";
    const idCampo = `campo-${campo}`;
    let control: ReactNode;

    if (campo === "edad" || campo === "tiempo_residencia_anios") {
      control = (
        <div className="relative max-w-56">
          <Input
            id={idCampo}
            inputMode={campo === "edad" ? "numeric" : "decimal"}
            value={form[campo]}
            onChange={(e) => setCampo(campo, e.target.value)}
            invalido={Boolean(error)}
            placeholder={campo === "edad" ? "Ej. 31" : "Ej. 2.5"}
            className="pr-14"
          />
          <span className="pointer-events-none absolute inset-y-0 right-3.5 grid place-items-center text-sm text-slate-400">años</span>
        </div>
      );
    } else if (campo === "condicion_laboral_actual") {
      control = (
        <OpcionesChips
          id={idCampo}
          opciones={CONDICIONES_LABORALES.map((c) => ({ valor: c, etiqueta: c }))}
          valor={form.condicion_laboral_actual}
          onChange={(v) => setCampo(campo, v)}
          permitirVacio
        />
      );
    } else {
      const cc = campo as CampoCategorico;
      let opciones = cat.opciones[cc] ?? [];
      if (cc === "obtuvo_titulo" || cc === "homologo_titulo_peru") opciones = opciones.filter((o) => o.valor !== NO_ESPECIFICADO);

      control = COMO_CHIPS.includes(cc) ? (
        <OpcionesChips id={idCampo} opciones={opciones} valor={form[campo]} onChange={(v) => setCampo(campo, v)} invalido={Boolean(error)} />
      ) : (
        <Select id={idCampo} value={form[campo]} onChange={(e) => setCampo(campo, e.target.value)} invalido={Boolean(error)}>
          <option value="">Seleccione…</option>
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.etiqueta}
            </option>
          ))}
        </Select>
      );
    }

    return (
      <Field
        key={campo}
        label={ETIQUETA_CAMPO[campo]}
        htmlFor={idCampo}
        requerido={requerido}
        error={error}
        ayuda={AYUDA[campo]}
        className={cn("animate-aparecer rounded-xl border p-4 transition-colors", error ? "border-red-200 bg-red-50/30" : "border-slate-200")}
      >
        {control}
      </Field>
    );
  }

  const esUltimo = paso === PASOS.length - 1;

  return (
    <div className="space-y-6">
      {calculando && <OverlayCalculo />}

      {/* Encabezado */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {perfil ? (esCompleto ? "Editar perfil y recalcular" : "Continuar evaluación") : "Registro y evaluación de perfil"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            10 preguntas alineadas a ENPOVE 2022 y ENAHOPV 2024 (INEI). La escolaridad y la brecha educativa se calculan solas.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <EstadoGuardado
            estado={auto.estado}
            ultimo={auto.ultimo}
            esCompleto={esCompleto}
            sinConsentimiento={!form.consentimiento_datos && tieneDatos(form)}
            conErrores={Object.keys(formato).length > 0}
            onReintentar={() => void auto.guardarAhora().catch(() => undefined)}
          />
          {perfil && !esCompleto && (
            <Button variante="peligroSuave" onClick={() => setConfirmarEliminar(true)}>
              <Trash2 className="size-4" /> Eliminar borrador
            </Button>
          )}
          <Button variante="secundario" onClick={guardarManual} cargando={guardandoManual || auto.estado === "guardando"}>
            <Save className="size-4" /> {esCompleto ? "Guardar cambios" : "Guardar borrador"}
          </Button>
        </div>
      </div>

      {errorAccion && (
        <Alert
          tono="error"
          titulo="No se pudo completar la acción."
          accion={
            <Button tamano="sm" variante="secundario" onClick={calcular}>
              Reintentar
            </Button>
          }
        >
          {errorAccion} Sus datos se conservan{perfil ? " como borrador" : ""}.
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          {/* Consentimiento: requisito para guardar cualquier dato */}
          {form.consentimiento_datos ? (
            <p className="mb-5 flex items-center gap-2 text-sm text-emerald-700">
              <ShieldCheck className="size-4" /> Consentimiento informado registrado (Ley N.° 29733).
              {!esCompleto && (
                <button className="text-xs text-slate-400 underline hover:text-slate-600" onClick={() => setForm((f) => ({ ...f, consentimiento_datos: false }))}>
                  Desmarcar
                </button>
              )}
            </p>
          ) : (
            <label
              className={cn(
                "mb-5 flex cursor-pointer gap-3 rounded-xl border p-4 text-sm transition-colors",
                mostrarErrores ? "border-red-300 bg-red-50" : "border-amber-200 bg-amber-50 hover:bg-amber-100/60",
              )}
            >
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-brand-700"
                checked={form.consentimiento_datos}
                onChange={(e) => setForm((f) => ({ ...f, consentimiento_datos: e.target.checked }))}
              />
              <span>
                <strong>Consentimiento informado.</strong> Declaro que informé a la persona sobre el uso de sus datos con
                fines de orientación laboral y que otorgó su consentimiento, conforme a la Ley N.° 29733. Sin esta
                confirmación no se guarda ningún dato.
              </span>
            </label>
          )}

          <Stepper pasos={estadoPasos} actual={paso} onIr={setPaso} />

          <div className="mt-6">
            <div className="mb-4">
              <h2 className="text-lg font-semibold">{PASOS[paso].titulo}</h2>
              <p className="text-sm text-slate-500">{PASOS[paso].descripcion}</p>
            </div>

            {!esUltimo ? (
              <div key={paso} className="grid gap-4 md:grid-cols-2">
                {PASOS[paso].campos.map(renderCampo)}
              </div>
            ) : (
              <div key="revision" className="space-y-4">
                {PASOS.slice(0, 3).map((p, i) => (
                  <div key={p.id} className="animate-aparecer rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                      <p className="text-sm font-semibold">{p.titulo}</p>
                      <button onClick={() => setPaso(i)} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                        <Pencil className="size-3" /> Editar
                      </button>
                    </div>
                    <dl className="grid gap-x-6 gap-y-2 p-4 sm:grid-cols-2">
                      {p.campos
                        .filter((c) => campoVisible(c, form, cat))
                        .map((c) => (
                          <div key={c}>
                            <dt className="text-xs text-slate-500">{ETIQUETA_CAMPO[c]}</dt>
                            <dd className={cn("text-sm font-medium", completos[c] ? "text-red-600" : "text-slate-900")}>
                              {valorLegible(c, form, cat) || (c === "condicion_laboral_actual" ? "—" : completos[c])}
                            </dd>
                          </div>
                        ))}
                    </dl>
                  </div>
                ))}
                <Alert tono="info">
                  Al calcular, el perfil queda como <strong>completo</strong> y el resultado se guarda en su historial. Podrá
                  editarlo y recalcular después; cada cálculo queda registrado.
                </Alert>
              </div>
            )}
          </div>

          {/* Navegación */}
          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <Button variante="secundario" onClick={() => setPaso((p) => Math.max(0, p - 1))} disabled={paso === 0}>
              <ArrowLeft className="size-4" /> Anterior
            </Button>
            {esUltimo ? (
              <Button onClick={calcular} tamano="lg" cargando={calculando}>
                {!calculando && <BrainCircuit className="size-4" />}
                {esCompleto ? "Recalcular predicción" : "Calcular predicción"}
              </Button>
            ) : (
              <Button onClick={() => setPaso((p) => p + 1)}>
                Siguiente <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </Card>

        <ResumenPerfil
          form={form}
          cat={cat}
          codigo={perfil?.codigo_identificador}
          estado={perfil ? perfil.estado_formulario : "nuevo"}
          completados={llenos}
          requeridos={requeridos.length}
          errores={errores}
          onIrPaso={setPaso}
        />
      </div>

      <Modal
        abierto={confirmarEliminar}
        onCerrar={() => setConfirmarEliminar(false)}
        titulo="¿Eliminar este borrador?"
        acciones={
          <>
            <Button variante="secundario" onClick={() => setConfirmarEliminar(false)}>
              Cancelar
            </Button>
            <Button variante="peligro" onClick={eliminar} cargando={eliminando}>
              Eliminar
            </Button>
          </>
        }
      >
        Se borrará el perfil {perfil?.codigo_identificador} y sus datos. Esta acción no se puede deshacer.
      </Modal>
    </div>
  );
}