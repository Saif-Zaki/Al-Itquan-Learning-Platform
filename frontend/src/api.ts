/** Thin client for the Al-Itqan REST API (base path /api/v1, proxied to the backend in dev). */
const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api/v1";
const TOKEN_KEY = "alitqan.token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

type Query = Record<string, string | number | boolean | undefined | null>;

export async function api<T = any>(method: string, path: string, body?: unknown, query?: Query): Promise<T> {
  const qs = query ? "?" + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== "").map(([k, v]) => [k, String(v)])).toString() : "";
  const token = tokenStore.get();
  const isFormData = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${qs}`, {
      method,
      headers: { ...(body && !isFormData ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0);
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    if (res.status === 401 && token) { tokenStore.clear(); window.dispatchEvent(new Event("alitqan:logout")); }
    throw new ApiError(json?.message ?? `Request failed (${res.status})`, res.status);
  }
  return json?.data as T;
}

export const get = <T = any>(path: string, query?: Query) => api<T>("GET", path, undefined, query);
export const post = <T = any>(path: string, body?: unknown) => api<T>("POST", path, body ?? {});

export type Role = "Student" | "Parent" | "Sheikh" | "Admin";
export type User = { id: string; _id?: string; fullName: string; email: string; role: "STUDENT" | "PARENT" | "SHEIKH" | "ADMIN"; [k: string]: any };

export const roleLabel = (r: User["role"]): Role => ({ STUDENT: "Student", PARENT: "Parent", SHEIKH: "Sheikh", ADMIN: "Admin" }[r] as Role);
export const shortName = (full: string) => (full.match(/\(([^)]+)\)/)?.[1] ?? full).trim();

export const auth = {
  login: (email: string, password: string) => post<{ user: User; token: string }>("/auth/login", { email, password }),
  register: (data: Record<string, unknown>) => post<{ user: User; token: string }>("/auth/register", data),
  me: () => get<User>("/auth/me"),
  forgot: (email: string) => post<{ devResetToken?: string } | null>("/auth/forgot-password", { email }),
  reset: (token: string, newPassword: string) => post("/auth/reset-password", { token, newPassword }),
};
