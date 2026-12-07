import type { Flight } from "./model";

export class ApiError extends Error {
  data: Record<string, unknown>;
  status: number;
  constructor(msg: string, data: Record<string, unknown>, status: number) {
    super(msg);
    this.data = data;
    this.status = status;
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch("/api" + path, init);
  let j: Record<string, unknown> = {};
  try {
    j = await r.json();
  } catch {
    /* sin cuerpo */
  }
  if (!r.ok) throw new ApiError(String(j.error || "No pudimos conectar con Beemo Air. Intenta de nuevo en un momento."), j, r.status);
  return j as T;
}

export const api = {
  flights: (route: string, from?: string, n = 8) =>
    call<Flight[]>(`/flights?route=${encodeURIComponent(route)}&n=${n}${from ? `&from=${from}` : ""}`),
  /** Todos los vuelos a la venta desde una fecha (la API entrega de a 40). */
  flightsAll: async (route: string, from?: string) => {
    const out: Flight[] = [];
    let next = from;
    for (let i = 0; i < 4; i++) {
      const page = await call<Flight[]>(`/flights?route=${encodeURIComponent(route)}&n=40${next ? `&from=${next}` : ""}`);
      out.push(...page.filter((f) => !out.some((g) => g.date === f.date)));
      if (page.length < 40) break;
      const last = new Date(page[page.length - 1].date + "T12:00:00Z");
      last.setUTCDate(last.getUTCDate() + 1);
      next = last.toISOString().slice(0, 10);
    }
    return out;
  },
  seats: (route: string, date: string) =>
    call<{ taken: string[]; avail: { eco: number; biz: number } }>(`/seats?route=${encodeURIComponent(route)}&date=${date}`),
  quote: (body: unknown) =>
    call<{ fares: number; seats: number; extras: number; infants: number; taxes: number; pass: number; total: number }>("/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  book: (body: unknown) =>
    call<BookingView>("/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
};

export interface BookingView {
  pnr: string;
  status: string;
  total: number;
  paid: number;
  due: number;
  expires: string | null;
  pay_url: string | null;
  pax: { first: string; last: string }[];
  legs: { route: string; date: string; fare: string; seats: (string | null)[]; extras: Record<string, boolean>[]; no: string; dep: string; arr: string }[];
  addons: { leg: number; key: string; status: string }[];
}
