import type { CampoCategorico, Catalogos, Perfil, PerfilIn } from "@/api/types";

export const NO_ESPECIFICADO = "No Especificado";

export interface FormPerfil {
  sexo: string;
  edad: string;
  estado_civil: string;
  nacionalidad: string;
  nivel_educ_venezuela: string;
  nivel_educ_peru: string;
  obtuvo_titulo: string;
  homologo_titulo_peru: string;
  tipo_permiso_migratorio: string;
  tiempo_residencia_anios: string;
  condicion_laboral_actual: string;
  consentimiento_datos: boolean;
}

export type CampoForm = Exclude<keyof FormPerfil, "consentimiento_datos">;
export type Errores = Partial<Record<CampoForm, string>>;

export const FORM_VACIO: FormPerfil = {
  sexo: "",
  edad: "",
  estado_civil: "",
  nacionalidad: "",
  nivel_educ_venezuela: "",
  nivel_educ_peru: "",
  obtuvo_titulo: "",
  homologo_titulo_peru: "",
  tipo_permiso_migratorio: "",
  tiempo_residencia_anios: "",
  condicion_laboral_actual: "",
  consentimiento_datos: false,
};

export const ETIQUETA_CAMPO: Record<CampoForm, string> = {
  sexo: "Sexo",
  edad: "Edad",
  estado_civil: "Estado civil",
  nacionalidad: "Nacionalidad",
  nivel_educ_venezuela: "Nivel educativo en el país de origen",
  nivel_educ_peru: "Nivel educativo en el Perú",
  obtuvo_titulo: "¿Obtuvo el título?",
  homologo_titulo_peru: "¿Homologó el título en el Perú?",
  tipo_permiso_migratorio: "Permiso migratorio actual",
  tiempo_residencia_anios: "Tiempo de residencia en el Perú",
  condicion_laboral_actual: "Situación laboral declarada",
};

export const ETIQUETA_CORTA: Record<CampoForm, string> = {
  sexo: "Sexo",
  edad: "Edad",
  estado_civil: "Estado civil",
  nacionalidad: "Nacionalidad",
  nivel_educ_venezuela: "Nivel en origen",
  nivel_educ_peru: "Nivel en el Perú",
  obtuvo_titulo: "Título",
  homologo_titulo_peru: "Homologación",
  tipo_permiso_migratorio: "Permiso",
  tiempo_residencia_anios: "Residencia",
  condicion_laboral_actual: "Situación laboral",
};

export const CONDICIONES_LABORALES = [
  "Desempleado(a)",
  "Empleo informal",
  "Empleo formal",
  "No sabe / no responde",
];

export const PASOS: { id: string; titulo: string; descripcion: string; campos: CampoForm[] }[] = [
  {
    id: "personal",
    titulo: "Datos personales",
    descripcion: "Características sociodemográficas",
    campos: ["sexo", "edad", "estado_civil", "nacionalidad"],
  },
  {
    id: "educacion",
    titulo: "Educación",
    descripcion: "Formación en el país de origen y en el Perú",
    campos: ["nivel_educ_venezuela", "nivel_educ_peru", "obtuvo_titulo", "homologo_titulo_peru"],
  },
  {
    id: "migracion",
    titulo: "Situación migratoria",
    descripcion: "Documentación y tiempo en el país",
    campos: ["tipo_permiso_migratorio", "tiempo_residencia_anios", "condicion_laboral_actual"],
  },
  { id: "revision", titulo: "Revisión", descripcion: "Confirmar y calcular", campos: [] },
];

export function aplicaTitulo(f: FormPerfil, cat: Catalogos): boolean {
  return cat.reglas.niveles_venezuela_con_titulo.includes(f.nivel_educ_venezuela);
}

export function aplicaHomologacion(f: FormPerfil, cat: Catalogos): boolean {
  return aplicaTitulo(f, cat) && f.obtuvo_titulo === "1";
}

export function campoVisible(campo: CampoForm, f: FormPerfil, cat: Catalogos): boolean {
  if (campo === "obtuvo_titulo") return aplicaTitulo(f, cat);
  if (campo === "homologo_titulo_peru") return aplicaHomologacion(f, cat);
  return true;
}

export function camposRequeridos(f: FormPerfil, cat: Catalogos): CampoForm[] {
  return PASOS.flatMap((p) => p.campos).filter(
    (c) => c !== "condicion_laboral_actual" && campoVisible(c, f, cat),
  );
}

export function aplicarCambio(f: FormPerfil, campo: CampoForm, valor: string, cat: Catalogos): FormPerfil {
  const nuevo = { ...f, [campo]: valor };
  if (!aplicaTitulo(nuevo, cat)) {
    nuevo.obtuvo_titulo = "";
    nuevo.homologo_titulo_peru = "";
  } else if (nuevo.obtuvo_titulo !== "1") {
    nuevo.homologo_titulo_peru = "";
  }
  return nuevo;
}

const aNumero = (s: string) => Number(s.trim().replace(",", "."));

export function erroresFormato(f: FormPerfil): Errores {
  const e: Errores = {};
  let edad: number | null = null;
  if (f.edad.trim() !== "") {
    const n = aNumero(f.edad);
    if (!Number.isInteger(n) || n < 14 || n > 99) e.edad = "Ingrese una edad entre 14 y 99 años.";
    else edad = n;
  }
  if (f.tiempo_residencia_anios.trim() !== "") {
    const n = aNumero(f.tiempo_residencia_anios);
    if (Number.isNaN(n) || n < 0 || n > 50) e.tiempo_residencia_anios = "Ingrese un valor entre 0 y 50 años.";
    else if (edad !== null && n > edad) e.tiempo_residencia_anios = "No puede ser mayor que la edad.";
  }
  if (f.condicion_laboral_actual.length > 40) e.condicion_laboral_actual = "Máximo 40 caracteres.";
  return e;
}

export function erroresCompletos(f: FormPerfil, cat: Catalogos): Errores {
  const e = erroresFormato(f);
  for (const c of camposRequeridos(f, cat)) {
    if (!e[c] && f[c].trim() === "") e[c] = "Campo obligatorio.";
  }
  return e;
}

export function tieneDatos(f: FormPerfil): boolean {
  return (Object.keys(FORM_VACIO) as (keyof FormPerfil)[]).some(
    (k) => k !== "consentimiento_datos" && (f[k] as string).trim() !== "",
  );
}

// ---------- conversión API <-> formulario ----------
const nulo = (s: string) => (s.trim() === "" ? null : s);

export function aPayload(f: FormPerfil, completar: boolean): PerfilIn {
  const edad = f.edad.trim() === "" ? null : aNumero(f.edad);
  const tiempo = f.tiempo_residencia_anios.trim() === "" ? null : aNumero(f.tiempo_residencia_anios);
  return {
    datos: {
      sexo: nulo(f.sexo),
      edad: edad !== null && Number.isFinite(edad) ? edad : null,
      estado_civil: nulo(f.estado_civil),
      nacionalidad: nulo(f.nacionalidad),
      nivel_educ_venezuela: nulo(f.nivel_educ_venezuela),
      nivel_educ_peru: nulo(f.nivel_educ_peru),
      obtuvo_titulo: nulo(f.obtuvo_titulo),
      homologo_titulo_peru: nulo(f.homologo_titulo_peru),
      tipo_permiso_migratorio: nulo(f.tipo_permiso_migratorio),
      tiempo_residencia_anios: tiempo !== null && Number.isFinite(tiempo) ? tiempo : null,
    },
    consentimiento_datos: f.consentimiento_datos,
    condicion_laboral_actual: nulo(f.condicion_laboral_actual),
    completar,
  };
}

/** Huella para saber si hay cambios sin guardar. */
export function firmaDe(f: FormPerfil): string {
  return JSON.stringify(aPayload(f, false));
}

export function desdePerfil(p: Perfil): FormPerfil {
  const d = p.datos;
  const texto = (v: unknown) => (v === null || v === undefined ? "" : String(v));
  // 'No Especificado' en título/homologación lo pone el servidor cuando no aplica: en el formulario va vacío.
  const sinNoEsp = (v: unknown) => (v === NO_ESPECIFICADO ? "" : texto(v));
  return {
    sexo: texto(d.sexo),
    edad: texto(d.edad),
    estado_civil: texto(d.estado_civil),
    nacionalidad: texto(d.nacionalidad),
    nivel_educ_venezuela: texto(d.nivel_educ_venezuela),
    nivel_educ_peru: texto(d.nivel_educ_peru),
    obtuvo_titulo: sinNoEsp(d.obtuvo_titulo),
    homologo_titulo_peru: sinNoEsp(d.homologo_titulo_peru),
    tipo_permiso_migratorio: texto(d.tipo_permiso_migratorio),
    tiempo_residencia_anios: texto(d.tiempo_residencia_anios),
    condicion_laboral_actual: p.condicion_laboral_actual ?? "",
    consentimiento_datos: p.consentimiento_datos,
  };
}

export const CAMPOS_CATEGORICOS: CampoCategorico[] = [
  "sexo",
  "estado_civil",
  "nacionalidad",
  "nivel_educ_venezuela",
  "nivel_educ_peru",
  "obtuvo_titulo",
  "homologo_titulo_peru",
  "tipo_permiso_migratorio",
];

/** Texto a mostrar para un valor del formulario. */
export function valorLegible(campo: CampoForm, f: FormPerfil, cat: Catalogos): string {
  const v = f[campo];
  if (v.trim() === "") return "";
  if ((CAMPOS_CATEGORICOS as string[]).includes(campo)) {
    return cat.opciones[campo as CampoCategorico]?.find((o) => o.valor === v)?.etiqueta ?? v;
  }
  if (campo === "edad") return `${v} años`;
  if (campo === "tiempo_residencia_anios") {
    const n = aNumero(v);
    return Number.isNaN(n) ? v : `${n} ${n === 1 ? "año" : "años"}`;
  }
  return v;
}