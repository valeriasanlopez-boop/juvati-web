// Cliente de la API de Juvatí (juvati-api). Si VITE_API_URL está vacío, la web usa solo los datos locales.
import type { Family } from "./types";

const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/$/, "");
export const apiEnabled = BASE.length > 0;

export class ApiError extends Error {
  status: number;
  detail: { code?: string; message?: string; attempts_left?: number; retry_after?: number };

  constructor(status: number, detail: unknown) {
    const parsed = typeof detail === "string" ? { message: detail } : ((detail as ApiError["detail"]) ?? {});
    super(parsed.message ?? `Error ${status}`);
    this.status = status;
    this.detail = parsed;
  }
}

interface Options {
  method?: string;
  body?: unknown;
  form?: FormData;
  token?: string | null;
  timeoutMs?: number;
}

async function request<T>(path: string, { method = "GET", body, form, token, timeoutMs = 12000 }: Options = {}): Promise<T> {
  if (!apiEnabled) throw new ApiError(0, "La API no está configurada");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${BASE}${path}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: form ?? (body ? JSON.stringify(body) : undefined),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const detail = data && typeof data === "object" && "detail" in data ? (data as { detail: unknown }).detail : null;
      // Los errores de validación de FastAPI llegan como lista; se resumen en una frase.
      if (Array.isArray(detail)) throw new ApiError(response.status, (detail[0]?.msg as string) ?? "Datos no válidos");
      throw new ApiError(response.status, detail ?? `Error ${response.status}`);
    }
    return data as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, "No se pudo conectar con el servidor");
  } finally {
    window.clearTimeout(timer);
  }
}

// ------------------------------------------------------------------ público

export interface ApiProduct {
  id: number;
  name: string;
  price: number;
  image: string;
  images?: string[];
  stock: number | null;
  available: boolean;
}

export interface ApiCatalog {
  families: Family[];
  products: ApiProduct[];
}

export const fetchCatalog = () => request<ApiCatalog>("/api/catalog");

export interface ApiOrder {
  code: string;
  status: "pending" | "confirmed" | "cancelled";
  total: number;
  items: { product_id: number; name: string; qty: number; price: number }[];
  note: string;
  created_at: string;
  whatsapp_text?: string;
  whatsapp_url?: string;
}

export const createOrder = (items: { product_id: number; qty: number }[], note = "") =>
  request<ApiOrder>("/api/orders", { method: "POST", body: { items, note } });

// ------------------------------------------------------------------ administración

export interface SessionInfo {
  /** false solo cuando la API corre en desarrollo y la petición viene de la misma máquina. */
  auth_required: boolean;
  mode: "development" | "production";
  key_source: "env" | "generated" | null;
}

export type StockStatus = "untracked" | "ok" | "low" | "out";
export type Section = "velas" | "yesos" | "accesorios";

export interface AdminProduct {
  id: number;
  name: string;
  price: number;
  family: string | null;
  variant_label: string;
  image: string;
  images: string[];
  drive_file_id: string | null;
  stock: number | null;
  min_stock: number | null;
  stock_status: StockStatus;
  sku: string;
  notes: string;
  active: boolean;
  available: boolean;
  updated_at: string | null;
}

export interface AdminFamily {
  slug: string;
  name: string;
  section: Section;
  religious: boolean;
  kids: boolean;
  gift: boolean;
  description: string;
  cover: number | null;
  active: boolean;
  order: number;
  product_count?: number;
}

export interface NewProduct {
  name: string;
  price: number;
  stock?: number | null;
  min_stock?: number | null;
  variant_label?: string;
  image?: string;
  images?: string[];
  sku?: string;
  notes?: string;
  active?: boolean;
  family?: string;
  new_family?: { name: string; section: Section };
}

export type ProductChanges = Partial<
  Pick<AdminProduct, "name" | "price" | "variant_label" | "image" | "images" | "family" | "active" | "sku" | "notes" | "min_stock">
> & { track_stock?: boolean };

export type MovementKind = "entrada" | "salida" | "ajuste";

export interface Movement {
  product_id: number;
  product_name?: string;
  delta: number;
  kind: MovementKind;
  reason: string;
  order_code: string | null;
  balance: number | null;
  at: string;
}

export type OrderStatus = "pending" | "confirmed" | "delivered" | "cancelled";
export type PayMethod = "efectivo" | "transferencia" | "nequi" | "daviplata" | "otro";
export type Channel = "whatsapp" | "presencial" | "instagram" | "otro";

export interface AdminOrder {
  code: string;
  status: OrderStatus;
  source: "web" | "admin";
  channel: Channel;
  customer: { name: string; phone: string };
  items: { product_id: number; name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paid: number;
  balance: number;
  payment_status: "unpaid" | "partial" | "paid";
  payments: { amount: number; method: PayMethod; note: string; at: string }[];
  note: string;
  created_at: string;
  confirmed_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  summary_text: string;
}

export interface NewOrder {
  customer_name: string;
  customer_phone: string;
  channel: Channel;
  items: { product_id: number; qty: number; unit_price?: number }[];
  discount: number;
  shipping: number;
  note: string;
  payment: { amount: number; method: PayMethod; note?: string } | null;
  confirm: boolean;
}

export interface Summary {
  products: { total: number; visible: number; hidden: number; tracked: number; out_of_stock: number; low_stock: number };
  restock: AdminProduct[];
  orders: { pending: number; pending_value: number; month_sales: number; month_count: number; receivable: number };
  movements: Movement[];
}

type StockBody = { delta: number; reason: string; kind?: MovementKind } | { set_to: number; reason: string; kind?: MovementKind };

export const adminLogin = (key: string) =>
  request<{ token: string; expires_in: number }>("/api/admin/login", { method: "POST", body: { key } });

export interface DriveItem {
  id: string;
  name: string;
  kind: "folder" | "image" | "video";
  mime: string;
  thumb: string | null;
  size: number | null;
}
export interface DriveListing {
  folder: string;
  trail: { id: string; name: string }[];
  items: DriveItem[];
  truncated: boolean;
}
export interface DriveSelection {
  file_id: string;
  name: string;
  kind: "image" | "video";
  url: string;
}

export const admin = {
  session: () => request<SessionInfo>("/api/admin/session", { timeoutMs: 8000 }),
  me: (token: string | null) => request<{ role: string }>("/api/admin/me", { token }),
  summary: (token: string | null) => request<Summary>("/api/admin/summary", { token }),

  products: (token: string | null) => request<AdminProduct[]>("/api/admin/products", { token }),
  createProduct: (token: string | null, body: NewProduct) =>
    request<AdminProduct>("/api/admin/products", { method: "POST", token, body }),
  patchProduct: (token: string | null, id: number, body: ProductChanges) =>
    request<AdminProduct>(`/api/admin/products/${id}`, { method: "PATCH", token, body }),
  deleteProduct: (token: string | null, id: number) =>
    request<{ ok: boolean; name: string; family_empty: boolean }>(`/api/admin/products/${id}`, { method: "DELETE", token }),
  duplicateProduct: (token: string | null, id: number) =>
    request<AdminProduct>(`/api/admin/products/${id}/duplicate`, { method: "POST", token }),
  bulkProducts: (token: string | null, ids: number[], action: "hide" | "show" | "delete") =>
    request<{ affected: number }>("/api/admin/products/bulk", { method: "POST", token, body: { ids, action } }),
  stock: (token: string | null, id: number, body: StockBody) =>
    request<AdminProduct>(`/api/admin/products/${id}/stock`, { method: "POST", token, body }),
  productMovements: (token: string | null, id: number) => request<Movement[]>(`/api/admin/products/${id}/movements`, { token }),
  movements: (token: string | null, limit = 30) => request<Movement[]>(`/api/admin/movements?limit=${limit}`, { token }),

  families: (token: string | null) => request<AdminFamily[]>("/api/admin/families", { token }),
  createFamily: (token: string | null, body: Pick<AdminFamily, "name" | "section"> & Partial<AdminFamily>) =>
    request<AdminFamily>("/api/admin/families", { method: "POST", token, body }),
  patchFamily: (token: string | null, slug: string, body: Partial<Omit<AdminFamily, "slug" | "order" | "product_count">>) =>
    request<AdminFamily>(`/api/admin/families/${slug}`, { method: "PATCH", token, body }),
  deleteFamily: (token: string | null, slug: string) =>
    request<{ ok: boolean }>(`/api/admin/families/${slug}`, { method: "DELETE", token }),
  reorderFamilies: (token: string | null, slugs: string[]) =>
    request<{ ok: boolean }>("/api/admin/families/reorder", { method: "POST", token, body: { slugs } }),

  orders: (token: string | null, filters: { status?: string; source?: string; q?: string } = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, value));
    const query = params.toString();
    return request<AdminOrder[]>(`/api/admin/orders${query ? `?${query}` : ""}`, { token });
  },
  registerOrder: (token: string | null, body: NewOrder) =>
    request<AdminOrder>("/api/admin/orders", { method: "POST", token, body }),
  patchOrder: (token: string | null, code: string, body: Partial<{ customer_name: string; customer_phone: string; note: string }>) =>
    request<AdminOrder>(`/api/admin/orders/${code}`, { method: "PATCH", token, body }),
  orderAction: (token: string | null, code: string, action: "confirm" | "deliver" | "cancel") =>
    request<AdminOrder>(`/api/admin/orders/${code}/${action}`, { method: "POST", token }),
  addPayment: (token: string | null, code: string, body: { amount: number; method: PayMethod; note?: string }) =>
    request<AdminOrder>(`/api/admin/orders/${code}/payments`, { method: "POST", token, body }),

  uploadImage: (token: string | null, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<{ file_id: string; url: string; storage: "drive" | "local" }>("/api/admin/images", {
      method: "POST",
      token,
      form,
      timeoutMs: 60000,
    });
  },
  driveBrowse: (token: string | null, folder: string, kind: "all" | "image" | "video" = "all") =>
    request<DriveListing>(`/api/admin/drive/browse?folder=${encodeURIComponent(folder)}&kind=${kind}`, { token, timeoutMs: 30000 }),
  driveSelect: (token: string | null, fileId: string) =>
    request<DriveSelection>("/api/admin/drive/select", { method: "POST", token, body: { file_id: fileId } }),
  driveStatus: (token: string | null) =>
    request<{ connected: boolean; can_browse?: boolean; configured: boolean; email?: string; redirect_uri: string; dev_storage: boolean }>(
      "/api/admin/drive/status",
      { token },
    ),
  driveConnect: (token: string | null) => request<{ auth_url: string }>("/api/admin/drive/connect", { token }),
  driveDisconnect: (token: string | null) => request<{ ok: boolean }>("/api/admin/drive", { method: "DELETE", token }),
};
