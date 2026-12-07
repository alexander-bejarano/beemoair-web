import { useEffect, useState } from "react";

const CITY: Record<string, string> = { MIA: "Miami", AXM: "Armenia", BAQ: "Barranquilla", BGA: "Bucaramanga" };
export const cityOf = (code: string) => CITY[code] ?? code;
export const depAt = (date: string, hhmm: string) => new Date(`${date}T${hhmm}:00-05:00`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
export const fmtDay = (date: string) =>
  cap(new Intl.DateTimeFormat("es-CO", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z")).replace(/\./g, ""));
export const fmtLong = (date: string) =>
  new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
export function duration(dep: string, arr: string): string {
  const [a, b] = dep.split(":").map(Number);
  const [c, d] = arr.split(":").map(Number);
  const m = (c * 60 + d - (a * 60 + b) + 1440) % 1440;
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
}
export function boarding(dep: string): string {
  const [h, m] = dep.split(":").map(Number);
  const t = (h * 60 + m - 40 + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
const pad = (n: number) => String(n).padStart(2, "0");
function countdown(ms: number): string {
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  return `${d > 0 ? d + " d " : ""}${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function FlightHud({ route, date, dep, arr, no }: { route: string; date: string | null; dep: string; arr: string; no: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const [o, d] = route.split("-");
  const board = date ? depAt(date, boarding(dep)).getTime() : null;
  return (
    <div className="bm-hud" role="group" aria-label="Datos del vuelo">
      <div className="bm-hud__route">
        <span className="bm-hud__code">{o}</span>
        <span className="bm-hud__line" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path d="M3 13.5 21 12 3 10.5l3 1.5-3 1.5Z" fill="currentColor" />
          </svg>
        </span>
        <span className="bm-hud__code">{d}</span>
        <span className="bm-hud__cities">
          {cityOf(o)} a {cityOf(d)} · {no}
        </span>
      </div>
      <dl className="bm-hud__facts">
        <div>
          <dt>Salida</dt>
          <dd>{date ? `${fmtDay(date)} · ${dep}` : "Elige la fecha"}</dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd>{duration(dep, arr)}, directo</dd>
        </div>
        <div>
          <dt>Embarque en</dt>
          <dd className="bm-hud__count">{board ? countdown(Math.max(0, board - now)) : "--:--:--"}</dd>
        </div>
      </dl>
    </div>
  );
}
