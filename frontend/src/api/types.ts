export type Rol = "trabajador" | "administrador";

export interface Institucion {
  id: string;
  nombre: string;
  siglas: string | null;
}

export interface Usuario {
  id: string;
  nombre_completo: string;
  correo: string;
  rol: Rol;
  institucion_id: string;
  institucion: Institucion | null;
}

export interface TokenOut {
  access_token: string;
  token_type: string;
  usuario: Usuario;
}

export type TipoEnlace = "invitacion" | "restablecimiento";

export interface EnlaceInfo {
  tipo: TipoEnlace;
  nombre_completo: string;
  correo: string;
  institucion: string;
  expira: string;
}

export type EstadoMiembro = "activo" | "pendiente" | "invitacion_vencida" | "desactivado";

export interface Miembro {
  id: string;
  nombre_completo: string;
  correo: string;
  estado: EstadoMiembro;
  fecha_creacion: string;
  perfiles_registrados: number;
  enlace_tipo: TipoEnlace | null;
  enlace_expira: string | null;
}

export interface EnlaceGenerado {
  miembro: Miembro;
  tipo: TipoEnlace;
  url: string;
  expira: string;
}

export interface Opcion {
  valor: string;
  etiqueta: string;
}

export type CampoCategorico =
  | "sexo"
  | "estado_civil"
  | "nacionalidad"
  | "nivel_educ_venezuela"
  | "nivel_educ_peru"
  | "obtuvo_titulo"
  | "homologo_titulo_peru"
  | "tipo_permiso_migratorio";

export interface Catalogos {
  opciones: Record<CampoCategorico, Opcion[]>;
  reglas: { niveles_venezuela_con_titulo: string[] };
}

export interface PerfilDatos {
  sexo?: string | null;
  edad?: number | null;
  estado_civil?: string | null;
  nacionalidad?: string | null;
  nivel_educ_venezuela?: string | null;
  nivel_educ_peru?: string | null;
  obtuvo_titulo?: string | null;
  homologo_titulo_peru?: string | null;
  tipo_permiso_migratorio?: string | null;
  tiempo_residencia_anios?: number | null;
}

export interface PerfilIn {
  datos: PerfilDatos;
  consentimiento_datos: boolean;
  condicion_laboral_actual?: string | null;
  completar: boolean;
}

export type EstadoFormulario = "borrador" | "completo";

export interface Perfil {
  id: string;
  codigo_identificador: string;
  estado_formulario: EstadoFormulario;
  consentimiento_datos: boolean;
  condicion_laboral_actual: string | null;
  datos: PerfilDatos & Record<string, unknown>;
  fecha_creacion: string;
  fecha_actualizacion: string;
}

export interface Paginado<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export type Clase = "Desempleado" | "Empleado_Formal" | "Empleado_Informal";
export type Nivel = "Bajo" | "Medio" | "Alto";

export interface NivelOut {
  evento: string;
  nivel: Nivel;
  lectura: string;
}

export interface Niveles {
  desempleo: NivelOut;
  formalidad: NivelOut;
}

export interface Factor {
  variable: string;
  nombre: string;
  valor: string | number;
  etiqueta: string | number;
  shap: number;
  empuja_hacia: string;
}

export interface Recomendacion {
  orden: number;
  id: string;
  area_id: string;
  area: string;
  texto: string;
}

export interface AreaRecomendada {
  area: string;
  cantidad: number;
}

export interface AreaEmpleo {
  rama: number;
  nombre: string;
  casos: number;
  pct_formal: number;
  puntaje: number;
}

export interface AreasEmpleo {
  formacion: string;
  descripcion_formacion: string;
  casos_referencia: number;
  areas: AreaEmpleo[];
  nota: string;
}

export interface Prediccion {
  id: string;
  perfil_id: string;
  codigo_identificador: string;
  fecha_prediccion: string;
  version_modelo: string;
  clase: Clase;
  clase_legible: string;
  niveles_riesgo: Niveles;
  etapa_explicada: string;
  sentido_shap: string;
  factores: Factor[];
  recomendaciones: Recomendacion[];
  areas_recomendadas: AreaRecomendada[];
  advertencia: string;
  areas_empleo: AreasEmpleo | null;
}

export interface PrediccionResumen {
  id: string;
  fecha_prediccion: string;
  version_modelo: string;
  clase: Clase;
  clase_legible: string;
  niveles_riesgo: Niveles;
}

export interface FiltrosHistorial {
  fecha_desde?: string;
  fecha_hasta?: string;
  resultado?: Clase | "";
  sexo?: string;
  nacionalidad?: string;
  q?: string;
  trabajador_id?: string;
}

export interface HistorialItem {
  perfil_id: string;
  codigo_identificador: string;
  prediccion_id: string;
  fecha_ultima_evaluacion: string;
  n_evaluaciones: number;
  clase: Clase;
  clase_legible: string;
  nivel_riesgo_desempleo: Nivel;
  nivel_prob_formalidad: Nivel;
  sexo: string | null;
  sexo_etiqueta: string | null;
  edad: number | null;
  nacionalidad: string | null;
  nacionalidad_etiqueta: string | null;
  condicion_laboral_actual?: string | null;
}

export interface ItemDistribucion {
  clave: string;
  etiqueta: string;
  cantidad: number;
  porcentaje: number;
}

export interface Estadisticas {
  resumen: {
    perfiles_registrados: number;
    borradores: number;
    pendientes_de_evaluar: number;
    perfiles_evaluados: number;
    evaluaciones_realizadas: number;
  };
  total_filtrado: number;
  por_resultado: ItemDistribucion[];
  por_nivel_desempleo: ItemDistribucion[];
  por_nivel_formalidad: ItemDistribucion[];
  por_sexo: ItemDistribucion[];
  por_nacionalidad: ItemDistribucion[];
  por_edad: ItemDistribucion[];
  areas_recomendadas: ItemDistribucion[];
  actividad_mensual: { mes: string; cantidad: number }[];
}

export interface AdminEstadisticas extends Estadisticas {
  por_trabajador: { usuario_id: string; nombre: string; perfiles_evaluados: number }[];
}

export type Verificacion =
  | {
      valido: true;
      fecha: string;
      resultado: string;
      codigo_perfil: string;
      version_modelo: string;
      institucion: string;
      hay_evaluacion_posterior: boolean;
    }
  | { valido: false };