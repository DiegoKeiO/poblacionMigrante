const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1").replace(/\/$/, "");
const TOKEN_KEY = "empleoia.token";

export const tokenStorage = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

export const AUTH_EXPIRED_EVENT = "empleoia:sesion-vencida";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type QueryValue = string | number | boolean | null | undefined;
export type Query = Record<string, QueryValue>;

interface Opciones {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  form?: Record<string, string>;
  query?: object;
  signal?: AbortSignal;
  auth?: boolean;
}

function construirUrl(path: string, query?: object): string {
  const url = new URL(API_URL + path);
  if (query) {
    for (const [k, v] of Object.entries(query as Query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

interface ErrorValidacion {
  loc?: (string | number)[];
  msg: string;
}

function mensajeDeError(status: number, data: unknown): string {
  const detail = (data as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return (detail as ErrorValidacion[])
      .map((e) => {
        const campo = (e.loc ?? []).filter((x) => x !== "body" && x !== "datos").join(".");
        return campo ? `${campo}: ${e.msg}` : e.msg;
      })
      .join(" · ");
  }
  if (status === 403) return "No tiene permisos para realizar esta acción.";
  if (status === 404) return "Recurso no encontrado.";
  if (status >= 500) return "Error interno del servidor. Intente nuevamente.";
  return `Error ${status}`;
}

async function enviar(path: string, op: Opciones = {}): Promise<Response> {
  const headers: Record<string, string> = {};
  const token = tokenStorage.get();
  const conAuth = op.auth !== false;
  if (conAuth && token) headers.Authorization = `Bearer ${token}`;

  let body: BodyInit | undefined;
  if (op.form) {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(op.form);
  } else if (op.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(op.body);
  }

  let res: Response;
  try {
    res = await fetch(construirUrl(path, op.query), {
      method: op.method ?? (body ? "POST" : "GET"),
      headers,
      body,
      signal: op.signal,
    });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "No se pudo conectar con el servidor. Verifique que la API esté en ejecución.");
  }

  if (!res.ok) {
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
    }
    if (res.status === 401 && conAuth && token) {
      tokenStorage.clear();
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    throw new ApiError(res.status, mensajeDeError(res.status, data), (data as { detail?: unknown })?.detail);
  }
  return res;
}

/** Petición que devuelve JSON (o undefined si es 204). */
export async function api<T>(path: string, op?: Opciones): Promise<T> {
  const res = await enviar(path, op);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

function nombreDesdeDisposition(header: string | null): string | null {
  if (!header) return null;
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8) return decodeURIComponent(utf8[1]);
  const simple = /filename="?([^";]+)"?/i.exec(header);
  return simple ? simple[1] : null;
}

export async function descargar(path: string, query?: object, nombrePorDefecto = "archivo"): Promise<void> {
  const res = await enviar(path, { query });
  const blob = await res.blob();
  const nombre = nombreDesdeDisposition(res.headers.get("Content-Disposition")) ?? nombrePorDefecto;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function expiracionDelToken(token: string): number | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}