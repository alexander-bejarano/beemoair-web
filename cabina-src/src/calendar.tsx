import { useEffect, useMemo, useRef, useState } from "react";

import { FAM, FAMS, usd } from "./model";
import type { Fam, Flight } from "./model";

/** La tarifa más barata con cupo para todos los pasajeros en ese vuelo. */
export function fromPrice(f: Flight, pax: number): { fam: Fam; price: number; left: number } | null {
  let best: { fam: Fam; price: number; left: number } | null = null;
  for (const x of FAMS) {
    if (x.key === "bc") continue;
    const left = f.left[x.key];
    if (left < pax) continue;
    const price = f.prices[x.key];
    if (!best || price < best.price) best = { fam: x.key, price, left };
  }
  if (!best && f.left.bc >= pax) best = { fam: "bc", price: f.prices.bc, left: f.left.bc };
  return best;
}

const usd0 = usd;
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DOW = ["L", "M", "M", "J", "V", "S", "D"];

function ymd(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function PriceCalendar(props: {
  label: string;
  flights: Flight[];
  selected: string | null;
  pax: number;
  onPick: (date: string) => void;
  onClose: () => void;
}) {
  const { flights, selected, pax } = props;
  const byDate = useMemo(() => new Map(flights.map((f) => [f.date, f])), [flights]);
  const months = useMemo(() => {
    const set = new Set(flights.map((f) => f.date.slice(0, 7)));
    return [...set].sort();
  }, [flights]);
  const [mi, setMi] = useState(() => Math.max(0, months.indexOf((selected ?? flights[0]?.date ?? "").slice(0, 7))));
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && props.onClose();
    const c = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) props.onClose();
    };
    window.addEventListener("keydown", k);
    const t = window.setTimeout(() => window.addEventListener("mousedown", c), 0);
    return () => {
      window.removeEventListener("keydown", k);
      window.removeEventListener("mousedown", c);
      window.clearTimeout(t);
    };
  }, [props]);

  const ym = months[mi] ?? months[0];
  if (!ym) return null;
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();

  const prices = flights.map((f) => fromPrice(f, pax)?.price).filter((p): p is number => p != null);
  const min = prices.length ? Math.min(...prices) : 0;
  const varies = prices.some((p) => p !== min);

  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="bm-cal" ref={box} role="dialog" aria-label={`${props.label}: precios por fecha`}>
      <div className="bm-cal__head">
        <button type="button" aria-label="Mes anterior" onClick={() => setMi((v) => Math.max(0, v - 1))} disabled={mi === 0}>
          ‹
        </button>
        <b>
          {props.label} · {MONTHS[m - 1]} {y}
        </b>
        <button type="button" aria-label="Mes siguiente" onClick={() => setMi((v) => Math.min(months.length - 1, v + 1))} disabled={mi >= months.length - 1}>
          ›
        </button>
      </div>
      <div className="bm-cal__grid" role="grid">
        {DOW.map((d, i) => (
          <span key={i} className="bm-cal__dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          if (d == null) return <span key={"e" + i} />;
          const date = ymd(y, m - 1, d);
          const f = byDate.get(date);
          if (!f) {
            return (
              <span key={date} className="bm-cal__off" aria-hidden="true">
                {d}
              </span>
            );
          }
          const fp = fromPrice(f, pax);
          const low = fp && varies && fp.price === min;
          const few = fp && fp.left <= 10;
          return (
            <button
              key={date}
              type="button"
              className="bm-cal__day"
              aria-pressed={selected === date}
              data-low={low || undefined}
              disabled={!fp}
              aria-label={`${d} de ${MONTHS[m - 1]}: ${fp ? `desde ${usd0(fp.price)} con ${FAM[fp.fam].name}${few ? `, quedan ${fp.left}` : ""}` : "agotado"}`}
              onClick={() => {
                props.onPick(date);
                props.onClose();
              }}
            >
              <b>{d}</b>
              <span>{fp ? usd0(fp.price) : "Agotado"}</span>
              {fp && fp.fam !== "light" ? <small>{FAM[fp.fam].name}</small> : few ? <small data-few>Quedan {fp.left}</small> : null}
            </button>
          );
        })}
      </div>
      <p className="bm-cal__note">
        {varies
          ? "En verde, las fechas más baratas. "
          : "Hoy todas las fechas tienen el mismo precio: escoge la que mejor te quede. "}
        Precio desde, por persona y trayecto, con tasas{pax > 1 ? `, con cupo para ${pax}` : ""}.
      </p>
    </div>
  );
}
