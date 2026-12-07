import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CSSProperties, FormEvent } from "react";

import { api, ApiError } from "./api";
import type { BookingView } from "./api";
import { FlightHud, boarding, cityOf, duration, fmtDay, fmtLong } from "./hud";
import {
  BIZ_LETTERS,
  BIZ_ROWS,
  ECO_LETTERS,
  EXTRA_LABEL,
  EXTRA_P,
  FAM,
  FAMS,
  ROWS,
  ZONE,
  ZONES,
  bestAvailable,
  buildSeats,
  cabinOk,
  cleanExtras,
  extrasFor,
  r2,
  seatKind,
  seatPrice,
  usd,
} from "./model";
import type { ExtraKey, Fam, Flight, Seat, ZoneKey } from "./model";
import { Deck } from "./deck";
import { PriceCalendar, fromPrice } from "./calendar";
import { scrollToDeck } from "./film";

declare global {
  interface Window {
    BeemoLegal?: {
      boxes: (o?: { refunds?: boolean; marketing?: boolean }) => string;
      collect: (root: Element) => Record<string, unknown>;
      missing: (c: Record<string, unknown>) => string;
    };
  }
}

type Step = "seats" | "pax" | "extras" | "review" | "done";
type Focus = { kind: "zone"; zone: ZoneKey } | { kind: "seat"; id: string } | null;
type Extras = Partial<Record<ExtraKey, boolean>>;
interface Pax {
  first: string;
  last: string;
}
type Breakdown = Awaited<ReturnType<typeof api.quote>>;

const NAME_RE = /^[A-Za-zÀ-ÿÑñ' -]{2,40}$/;
const MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STEPS: [Step, string][] = [
  ["seats", "Vuelo y asientos"],
  ["pax", "Pasajeros"],
  ["extras", "Equipaje"],
  ["review", "Revisión y pago"],
  ["done", "Reserva"],
];
const zoneVar = (k: ZoneKey) => ({ "--fare": ZONE[k].color }) as CSSProperties;
const addDay = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() + 1);
  return x.toISOString().slice(0, 10);
};
const flip = (r: string) => r.split("-").reverse().join("-");

function refCode(): unknown {
  try {
    const r = JSON.parse(localStorage.getItem("beemo-ref") || "null");
    return r && r.exp > Date.now() ? r : undefined;
  } catch {
    return undefined;
  }
}

export function Booking({ deckSlot, deckOn, heroSlot }: { deckSlot: HTMLElement | null; deckOn: boolean; heroSlot: HTMLElement | null }) {
  const seats = useMemo(() => buildSeats(), []);
  const seatById = useMemo(() => new Map(seats.map((s) => [s.id, s])), [seats]);

  const [route, setRoute] = useState("MIA-AXM");
  const [trip, setTrip] = useState<"ow" | "rt">("ow");
  const [outs, setOuts] = useState<Flight[] | null>(null);
  const [backs, setBacks] = useState<Flight[] | null>(null);
  const [outDate, setOutDate] = useState<string | null>(null);
  const [backDate, setBackDate] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [taken, setTaken] = useState<Set<string>>(() => new Set());
  const [pax, setPax] = useState(1);
  const [fam, setFam] = useState<Fam>("light");
  const [maxPrice, setMaxPrice] = useState(2000);
  const [selected, setSelected] = useState<string[]>([]);
  const [focus, setFocus] = useState<Focus>(null);
  const [note, setNote] = useState<{ text: string; switchTo?: Fam } | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [listView, setListView] = useState(false);
  const [step, setStep] = useState<Step>("seats");
  const [paxData, setPaxData] = useState<Pax[]>([]);
  const [contact, setContact] = useState({ email: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [extras, setExtras] = useState<Extras[]>([]);
  const [quote, setQuote] = useState<Breakdown | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<BookingView | null>(null);
  const [qrs, setQrs] = useState<string[]>([]);
  const [cal, setCal] = useState<"out" | "back" | null>(null);

  const section = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const legal = useRef<HTMLDivElement>(null);
  const handlers = useRef<{ seat: (s: Seat) => void; zone: (z: ZoneKey) => void }>({ seat: () => undefined, zone: () => undefined });

  const out = outs?.find((f) => f.date === outDate) ?? null;
  const back = trip === "rt" ? backs?.find((f) => f.date === backDate) ?? null : null;
  const famPrice = out ? out.prices[fam] : 0;
  const tax = out ? out.tax : 109.75;
  const [o, d] = route.split("-");

  // vuelos reales a la venta
  useEffect(() => {
    let live = true;
    setOuts(null);
    setLoadErr("");
    api
      .flightsAll(route)
      .then((f) => {
        if (!live) return;
        setOuts(f);
        setOutDate(f[0]?.date ?? null);
        if (f[0]) setMaxPrice(Math.ceil(Math.max(...Object.values(f[0].prices)) + 30));
      })
      .catch((e: Error) => live && setLoadErr(e.message));
    return () => {
      live = false;
    };
  }, [route]);

  useEffect(() => {
    if (trip !== "rt" || !outDate) {
      setBacks(null);
      return;
    }
    let live = true;
    api
      .flightsAll(flip(route), addDay(outDate))
      .then((f) => {
        if (!live) return;
        setBacks(f);
        setBackDate((cur) => (cur && f.some((x) => x.date === cur) ? cur : f[0]?.date ?? null));
      })
      .catch(() => live && setBacks([]));
    return () => {
      live = false;
    };
  }, [trip, route, outDate]);

  const loadTaken = useCallback(async () => {
    if (!outDate) return;
    try {
      const r = await api.seats(route, outDate);
      const t = new Set(r.taken);
      setTaken(t);
      setSelected((p) => p.filter((id) => !t.has(id)));
    } catch {
      /* se queda el último mapa */
    }
  }, [route, outDate]);
  useEffect(() => {
    setSelected([]);
    loadTaken();
  }, [loadTaken]);

  const priceFor = useCallback((s: Seat) => r2(famPrice + seatPrice(fam, s.row)), [famPrice, fam]);
  const dimmed = useMemo(
    () => new Set(seats.filter((s) => !cabinOk(fam, s.row) || priceFor(s) > maxPrice).map((s) => s.id)),
    [seats, fam, priceFor, maxPrice],
  );
  useEffect(() => {
    setSelected((p) => (p.length > pax ? p.slice(p.length - pax) : p));
  }, [pax]);
  useEffect(() => {
    setSelected((p) => p.filter((id) => cabinOk(fam, parseInt(id, 10))));
  }, [fam]);

  const selSeats = useMemo(() => selected.map((id) => seatById.get(id)).filter((s): s is Seat => !!s), [selected, seatById]);

  const pickSeat = useCallback(
    (s: Seat, opts: { toggle: boolean; fly: boolean }) => {
      if (taken.has(s.id)) {
        setNote({ text: `El asiento ${s.id} ya está ocupado.` });
        return;
      }
      if (!cabinOk(fam, s.row)) {
        setNote(
          s.row <= BIZ_ROWS
            ? { text: `El ${s.id} es de Business Class: va con la tarifa Flex BC.`, switchTo: "bc" }
            : { text: `Con Flex BC te sientas en Business. Para el ${s.id} elige una tarifa de economía.`, switchTo: "plus" },
        );
        return;
      }
      if (priceFor(s) > maxPrice) {
        setNote({ text: `El ${s.id} cuesta ${usd(priceFor(s))} por persona y supera tu precio máximo.` });
        return;
      }
      setSelected((prev) => {
        if (prev.includes(s.id)) return opts.toggle ? prev.filter((i) => i !== s.id) : prev;
        const next = [...prev, s.id];
        while (next.length > pax) next.shift();
        return next;
      });
      setNote(null);
      if (opts.fly) setFocus({ kind: "seat", id: s.id });
    },
    [taken, fam, priceFor, maxPrice, pax],
  );
  handlers.current = {
    seat: (s) => pickSeat(s, { toggle: false, fly: true }),
    zone: (z) => {
      setFocus({ kind: "zone", zone: z });
    },
  };
  const toMap = () => {
    setFocus(null);
  };
  const removeSeat = (id: string) => setSelected((p) => p.filter((x) => x !== id));
  const best = () => {
    const ids = bestAvailable(seats, taken, pax, fam, famPrice, maxPrice);
    if (!ids) {
      setNote({ text: "No hay asientos juntos con esos filtros. Sube el precio máximo o cambia la tarifa." });
      return;
    }
    setSelected(ids);
    setNote({ text: `Listo: ${ids.join(", ")}. Los mejores asientos juntos dentro de tu presupuesto.` });
    const s = seatById.get(ids[0]);
    if (s) setFocus({ kind: "zone", zone: s.zone });
  };

  const seatsCost = r2(selSeats.reduce((t, s) => t + seatPrice(fam, s.row), 0));
  const legsN = trip === "rt" ? 2 : 1;
  const fareCost = r2(famPrice * pax + (back ? back.prices[fam] * pax : 0));
  const extrasCost = r2(extras.reduce((t, e) => t + (Object.keys(cleanExtras(fam, e)) as ExtraKey[]).reduce((a, k) => a + EXTRA_P[k], 0) * legsN, 0));
  const estimate = r2(fareCost + seatsCost + extrasCost);
  const leftOut = out ? out.left[fam] : 0;
  const leftBack = back ? back.left[fam] : 99;
  const soldOut = leftOut < pax || (trip === "rt" && leftBack < pax);

  const scrollPanel = () => window.requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  const goPax = () => {
    if (!out) return;
    if (trip === "rt" && !back) {
      setNote({ text: "Elige la fecha de regreso." });
      return;
    }
    if (soldOut) {
      setNote({ text: `No quedan ${pax} cupos en la tarifa ${FAM[fam].name} para ese vuelo. Prueba otra tarifa o fecha.` });
      return;
    }
    if (selSeats.length !== pax) {
      setNote({ text: `Elige ${pax - selSeats.length} asiento(s) más para continuar.` });
      return;
    }
    setPaxData((p) => selSeats.map((_, i) => p[i] ?? { first: "", last: "" }));
    setExtras((p) => selSeats.map((_, i) => p[i] ?? {}));
    setStep("pax");
    scrollPanel();
  };

  const submitPax = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    paxData.forEach((p, i) => {
      if (!NAME_RE.test(p.first.trim())) er[`${i}.first`] = "Escribe el nombre como aparece en el pasaporte.";
      if (!NAME_RE.test(p.last.trim())) er[`${i}.last`] = "Escribe los apellidos como aparecen en el pasaporte.";
    });
    if (!MAIL_RE.test(contact.email.trim())) er.email = "Escribe un correo válido: ahí te llega la reserva.";
    if (contact.phone.trim() && !/^[+\d][\d\s().-]{6,19}$/.test(contact.phone.trim())) er.phone = "Revisa el teléfono o déjalo en blanco.";
    setErrors(er);
    if (!Object.keys(er).length) {
      setStep(fam === "bc" ? "review" : "extras");
      if (fam === "bc") void runQuote();
      scrollPanel();
    }
  };

  const body = (withConsents?: Record<string, unknown>) => {
    const ex = paxData.map((_, i) => cleanExtras(fam, extras[i] ?? {}));
    const legs = [{ route, date: outDate, fare: fam, seats: selected.slice(), extras: ex }];
    if (trip === "rt" && back) legs.push({ route: flip(route), date: back.date, fare: fam, seats: paxData.map(() => null) as unknown as string[], extras: ex });
    return {
      legs,
      pax: paxData.map((p) => ({ first: p.first.trim(), last: p.last.trim(), inf: false })),
      contact: { email: contact.email.trim(), phone: contact.phone.trim() },
      ref: refCode(),
      ...(withConsents ? { consents: withConsents } : {}),
    };
  };

  async function runQuote() {
    setQuote(null);
    setErr("");
    try {
      setQuote(await api.quote(body()));
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const confirm = async () => {
    const L = window.BeemoLegal;
    const lc = L && legal.current ? L.collect(legal.current) : { terms: false, privacy: false };
    const miss = L ? L.missing(lc) : "Acepta los Términos y la Política de privacidad para continuar.";
    if (miss) {
      setErr(miss);
      return;
    }
    setErr("");
    setBusy(true);
    try {
      const r = await api.book(body(lc));
      setResult(r);
      const { default: QRCode } = await import("qrcode");
      const leg = r.legs[0];
      setQrs(
        await Promise.all(
          r.pax.map((p, i) =>
            QRCode.toDataURL(`BEEMO AIR | Reserva ${r.pnr} | ${p.last.toUpperCase()}/${p.first.toUpperCase()} | ${leg.no} ${leg.route} ${leg.date} | Asiento ${leg.seats[i] ?? "por asignar"}`, {
              margin: 1,
              width: 240,
              color: { dark: "#0B182A", light: "#FFFFFF" },
            }),
          ),
        ),
      );
      try {
        const FN = Object.fromEntries(FAMS.map((f) => [f.key, f.name]));
        const rec = {
          pnr: r.pnr,
          last: r.pax[0]?.last ?? "",
          status: r.status,
          expires: r.expires,
          pay_url: r.pay_url,
          due: r.due,
          legs: r.legs.map((l) => ({ route: l.route, date: l.date, dep: l.dep, arr: l.arr, no: l.no, fare: FN[l.fare], fk: l.fare, ex: l.extras, seats: l.seats })),
          pax: r.pax.map((p) => p.first + " " + p.last),
          adds: {},
          passes: "",
        };
        const all = JSON.parse(localStorage.getItem("beemo-bookings") || "[]").filter((x: { pnr: string }) => x.pnr !== rec.pnr);
        all.unshift(rec);
        localStorage.setItem("beemo-bookings", JSON.stringify(all.slice(0, 10)));
      } catch {
        /* sin almacenamiento local */
      }
      setStep("done");
      scrollPanel();
    } catch (e) {
      const ae = e as ApiError;
      if (ae.data?.code === "seat_taken") {
        await loadTaken();
        setStep("seats");
        setNote({ text: ae.message });
      } else setErr(ae.message);
    } finally {
      setBusy(false);
    }
  };

  const restart = () => {
    setResult(null);
    setQrs([]);
    setSelected([]);
    setStep("seats");
    loadTaken();
    toMap();
  };

  const stepIndex = STEPS.findIndex(([k]) => k === step);
  const zoneFocus = focus?.kind === "zone" ? ZONE[focus.zone] : null;
  const seatFocus = focus?.kind === "seat" ? seatById.get(focus.id) ?? null : null;
  const minAll = out ? Math.floor(Math.min(...Object.values(out.prices))) : 0;
  const maxAll = out ? Math.ceil(Math.max(...Object.values(out.prices)) + 30) : 2000;
  const filterLabel = `${pax} ${pax === 1 ? "pasajero" : "pasajeros"} · ${FAM[fam].name} · hasta ${usd(Math.min(maxPrice, maxAll))}`;

  const famCards = (
    <div className="bm-fams" role="radiogroup" aria-label="Tipo de tarifa">
      {FAMS.map((f) => {
        const p = out ? out.prices[f.key] : 0;
        const left = out ? out.left[f.key] : 0;
        const off = !out || left < pax;
        return (
          <button
            key={f.key}
            type="button"
            role="radio"
            aria-checked={fam === f.key}
            className="bm-fam"
            disabled={off}
            onClick={() => {
              setFam(f.key);
              setNote(null);
            }}
          >
            <b>{f.name}</b>
            <span className="bm-fam__p">{out ? usd(r2(p - tax)) : "--"}</span>
            <small>{off ? (left ? `Quedan ${left}` : "Agotada") : `+ ${usd(tax)} de tasas`}</small>
          </button>
        );
      })}
    </div>
  );

  const deckReserve = (s: Seat, f: Fam) => {
    if (f !== fam) setFam(f);
    setSelected((prev) => {
      const keep = prev.filter((id) => id !== s.id && cabinOk(f, parseInt(id, 10)) && !taken.has(id));
      const next = [...keep, s.id];
      while (next.length > pax) next.shift();
      return next;
    });
    setNote(null);
  };
  const deckContinue = () => {
    if (step !== "seats") {
      scrollPanel();
      return;
    }
    goPax();
  };

  const deck = deckSlot
    ? createPortal(
        <Deck
          on={deckOn}
          seats={seats}
          taken={taken}
          selected={selected}
          pax={pax}
          setPax={setPax}
          fam={fam}
          setFam={setFam}
          route={route}
          setRoute={(r) => step === "seats" && setRoute(r)}
          outs={outs}
          outDate={outDate}
          setOutDate={(d) => step === "seats" && setOutDate(d)}
          out={out}
          onReserve={deckReserve}
          onRemove={removeSeat}
          onBest={best}
          onContinue={deckContinue}
          estimate={estimate}
        />,
        deckSlot,
      )
    : null;

  const ORIGINS = ["MIA", "AXM"];
  const fpOut = out ? fromPrice(out, pax) : null;
  const fpBack = back ? fromPrice(back, pax) : null;
  const hero = heroSlot
    ? createPortal(
        <form
          className="bm-search"
          aria-label="Busca tu vuelo"
          onSubmit={(e) => {
            e.preventDefault();
            setCal(null);
            if (out && fpOut && out.left[fam] < pax) setFam(fpOut.fam);
            scrollToDeck();
          }}
        >
          <div className="bm-search__top">
            <div className="bm-seg bm-seg--sm" role="group" aria-label="Tipo de viaje">
              <button type="button" aria-pressed={trip === "rt"} onClick={() => setTrip("rt")} disabled={step !== "seats"}>
                Ida y vuelta
              </button>
              <button type="button" aria-pressed={trip === "ow"} onClick={() => setTrip("ow")} disabled={step !== "seats"}>
                Solo ida
              </button>
            </div>
          </div>
          <div className="bm-search__fields">
            <label className="bm-search__f">
              <span>Desde</span>
              <select value={o} onChange={(e) => setRoute(`${e.target.value}-${e.target.value === "MIA" ? "AXM" : "MIA"}`)} disabled={step !== "seats"}>
                {ORIGINS.map((c) => (
                  <option key={c} value={c}>
                    {cityOf(c)} ({c})
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="bm-search__swap" aria-label="Invertir origen y destino" onClick={() => setRoute(flip(route))} disabled={step !== "seats"}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path d="M7 7h13l-4-4M17 17H4l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <label className="bm-search__f">
              <span>Hacia</span>
              <select value={d} onChange={(e) => setRoute(`${e.target.value === "MIA" ? "AXM" : "MIA"}-${e.target.value}`)} disabled={step !== "seats"}>
                {ORIGINS.map((c) => (
                  <option key={c} value={c}>
                    {cityOf(c)} ({c})
                  </option>
                ))}
              </select>
            </label>
            <div className="bm-search__f">
              <span id="bm-hida">Ida</span>
              <button
                type="button"
                className="bm-search__date"
                aria-labelledby="bm-hida"
                aria-expanded={cal === "out"}
                disabled={step !== "seats" || !outs?.length}
                onClick={() => setCal((c) => (c === "out" ? null : "out"))}
              >
                {out ? (
                  <>
                    <b>{fmtDay(out.date)}</b>
                    <span>{fpOut ? `desde ${usd(fpOut.price)}` : "Agotado"}</span>
                  </>
                ) : (
                  <b>{outs ? "Sin vuelos" : "Buscando vuelos…"}</b>
                )}
              </button>
            </div>
            {trip === "rt" ? (
              <div className="bm-search__f">
                <span id="bm-hvta">Vuelta</span>
                <button
                  type="button"
                  className="bm-search__date"
                  aria-labelledby="bm-hvta"
                  aria-expanded={cal === "back"}
                  disabled={step !== "seats" || !backs?.length}
                  onClick={() => setCal((c) => (c === "back" ? null : "back"))}
                >
                  {back ? (
                    <>
                      <b>{fmtDay(back.date)}</b>
                      <span>{fpBack ? `desde ${usd(fpBack.price)}` : "Agotado"}</span>
                    </>
                  ) : (
                    <b>{backs && !backs.length ? "Sin regresos" : "Buscando…"}</b>
                  )}
                </button>
              </div>
            ) : null}
            <div className="bm-search__f bm-search__pax">
              <span id="bm-hpax">Pasajeros</span>
              <div className="bm-stepper bm-stepper--sm" role="group" aria-labelledby="bm-hpax">
                <button type="button" aria-label="Quitar un pasajero" onClick={() => setPax((n) => Math.max(1, n - 1))}>
                  −
                </button>
                <output aria-live="polite">{pax}</output>
                <button type="button" aria-label="Agregar un pasajero" onClick={() => setPax((n) => Math.min(6, n + 1))}>
                  +
                </button>
              </div>
            </div>
            <button type="submit" className="bm-search__go" disabled={!out}>
              Escoger mi silla
            </button>
          </div>
          {cal === "out" && outs?.length ? (
            <PriceCalendar label="Ida" flights={outs} selected={outDate} pax={pax} onPick={setOutDate} onClose={() => setCal(null)} />
          ) : null}
          {cal === "back" && backs?.length ? (
            <PriceCalendar label="Vuelta" flights={backs} selected={backDate} pax={pax} onPick={setBackDate} onClose={() => setCal(null)} />
          ) : null}
          {out && fpOut ? (
            <p className="bm-search__total">
              {trip === "rt" && back && fpBack ? (
                <>
                  Ida {usd(fpOut.price)} + vuelta {usd(fpBack.price)} ={" "}
                  <b>
                    {usd(r2(fpOut.price + fpBack.price))} por persona
                  </b>
                </>
              ) : (
                <>
                  Desde <b>{usd(fpOut.price)} por persona</b>
                </>
              )}
              {pax > 1 ? (
                <>
                  {" "}
                  · {pax} pasajeros: <b>{usd(r2((fpOut.price + (trip === "rt" && fpBack ? fpBack.price : 0)) * pax))}</b>
                </>
              ) : null}
              <span className="bm-search__meta">
                {" "}
                · {FAM[fpOut.fam].name}, con tasas · {out.season}
              </span>
            </p>
          ) : loadErr ? (
            <p className="bm-search__total">{loadErr}</p>
          ) : null}
        </form>,
        heroSlot,
      )
    : null;

  return (
    <>
    {hero}
    {deck}
    <section ref={section} id="reserva" className="bm-book" aria-labelledby="bm-book-title">
      <div className="bm-book__head">
        <h2 id="bm-book-title" className="bm-h2">
          Reserva tu asiento
        </h2>
        <p className="bm-lead">Elige vuelo y tarifa, y toma tu asiento en el Boeing 737. Precios por persona y trayecto; las tasas van aparte.</p>
      </div>

      <div className="bm-trip">
        <div className="bm-seg" role="group" aria-label="Ruta">
          {["MIA-AXM", "AXM-MIA"].map((r) => (
            <button key={r} type="button" aria-pressed={route === r} onClick={() => setRoute(r)} disabled={step !== "seats"}>
              {cityOf(r.split("-")[0])} a {cityOf(r.split("-")[1])}
            </button>
          ))}
        </div>
        <div className="bm-seg" role="group" aria-label="Tipo de viaje">
          <button type="button" aria-pressed={trip === "ow"} onClick={() => setTrip("ow")} disabled={step !== "seats"}>
            Solo ida
          </button>
          <button type="button" aria-pressed={trip === "rt"} onClick={() => setTrip("rt")} disabled={step !== "seats"}>
            Ida y vuelta
          </button>
        </div>
      </div>

      {loadErr ? (
        <p className="bm-note" role="alert">
          {loadErr}
        </p>
      ) : outs && !outs.length ? (
        <p className="bm-note" role="status">
          Por ahora no hay vuelos a la venta en esta ruta. Escríbenos a <a href="mailto:management@beemoair.com">management@beemoair.com</a>.
        </p>
      ) : (
        <>
          <div className="bm-dates" role="radiogroup" aria-label="Fecha de ida">
            <span className="bm-label">Ida</span>
            {(outs ?? []).map((f) => (
              <button key={f.date} type="button" role="radio" aria-checked={outDate === f.date} onClick={() => setOutDate(f.date)} disabled={step !== "seats"}>
                <b>{fmtDay(f.date)}</b>
                <small>{f.dep}</small>
              </button>
            ))}
            {!outs ? <span className="bm-muted">Buscando vuelos…</span> : null}
          </div>
          {trip === "rt" ? (
            <div className="bm-dates" role="radiogroup" aria-label="Fecha de regreso">
              <span className="bm-label">Regreso</span>
              {(backs ?? []).map((f) => (
                <button key={f.date} type="button" role="radio" aria-checked={backDate === f.date} onClick={() => setBackDate(f.date)} disabled={step !== "seats"}>
                  <b>{fmtDay(f.date)}</b>
                  <small>{f.dep}</small>
                </button>
              ))}
              {backs && !backs.length ? <span className="bm-muted">No hay regresos a la venta después de esa fecha.</span> : null}
            </div>
          ) : null}
        </>
      )}

      {out ? <FlightHud route={route} date={outDate} dep={out.dep} arr={out.arr} no={out.no} /> : null}

      <ol className="bm-steps" aria-label="Pasos de la reserva">
        {STEPS.map(([k, label], i) => (
          <li key={k} aria-current={k === step ? "step" : undefined} data-done={i < stepIndex || undefined}>
            <span>{i + 1}</span>
            {label}
          </li>
        ))}
      </ol>

      <div className="bm-book__grid" hidden={step !== "seats"}>
        <div className="bm-map">
          <div className="bm-filters" data-open={filtersOpen || undefined}>
            <button type="button" className="bm-filters__toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((v) => !v)}>
              Filtros: {filterLabel}
            </button>
            <div className="bm-filters__body">
              {famCards}
              <div className="bm-filters__row">
                <div className="bm-field">
                  <span className="bm-label" id="bm-pax-l">
                    Pasajeros
                  </span>
                  <div className="bm-stepper" role="group" aria-labelledby="bm-pax-l">
                    <button type="button" aria-label="Quitar un pasajero" onClick={() => setPax((p) => Math.max(1, p - 1))}>
                      −
                    </button>
                    <output aria-live="polite">{pax}</output>
                    <button type="button" aria-label="Agregar un pasajero" onClick={() => setPax((p) => Math.min(6, p + 1))}>
                      +
                    </button>
                  </div>
                </div>
                <label className="bm-field bm-field--grow">
                  <span className="bm-label">
                    Precio máximo por persona (tarifa, tasas y asiento): <b>{usd(Math.min(maxPrice, maxAll))}</b>
                  </span>
                  <input type="range" min={minAll} max={maxAll} step={1} value={Math.min(maxPrice, maxAll)} onChange={(e) => setMaxPrice(Number(e.target.value))} />
                </label>
                <button type="button" className="bm-best" onClick={best} disabled={!out}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7Z" fill="currentColor" />
                  </svg>
                  Mejor disponible
                </button>
              </div>
            </div>
          </div>

          <ul className="bm-legend" aria-label="Zonas del avión, de adelante hacia atrás">
            {ZONES.map((z) => {
              const sp = seatPrice(fam, z.rows[0]);
              return (
                <li key={z.key} style={zoneVar(z.key)}>
                  <button type="button" onClick={() => handlers.current.zone(z.key)}>
                    <i aria-hidden="true" />
                    {z.name}
                    <small>{!cabinOk(fam, z.rows[0]) ? "otra tarifa" : sp ? `+ ${usd(sp)}` : "sin cargo"}</small>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="bm-deckcta">
            <p>Escoge tu silla directamente sobre el avión: pasa por cada silla para ver su precio y tócala para verla por dentro.</p>
            <button type="button" className="bm-ghost" onClick={() => scrollToDeck()}>
              Ir al avión
            </button>
          </div>

          <div className="bm-listbar">
            <button type="button" className="bm-linkish" aria-expanded={listView} onClick={() => setListView((v) => !v)}>
              {listView ? "Ocultar la lista de sillas" : "Elegir desde una lista"}
            </button>
          </div>
          {listView ? (
            <div className="bm-list" role="grid" aria-label="Mapa de asientos en lista">
              {Array.from({ length: ROWS }, (_, i) => i + 1).map((row) => {
                const letters = row <= BIZ_ROWS ? BIZ_LETTERS : ECO_LETTERS;
                const z = seatById.get(`${row}A`)?.zone ?? "rear";
                return (
                  <div key={row} className="bm-list__row" role="row" style={zoneVar(z)}>
                    <span className="bm-list__n" role="rowheader">
                      {row}
                    </span>
                    {letters.map((l, j) => {
                      const s = seatById.get(`${row}${l}`);
                      if (!s) return null;
                      const off = taken.has(s.id) || dimmed.has(s.id);
                      return (
                        <span key={l} role="gridcell" className={j === letters.length / 2 ? "bm-list__gap" : undefined}>
                          <button
                            type="button"
                            className="bm-list__seat"
                            aria-pressed={selected.includes(s.id)}
                            disabled={off}
                            aria-label={`Asiento ${s.id}, ${ZONE[s.zone].name}, ${seatKind(s)}, ${taken.has(s.id) ? "ocupado" : usd(priceFor(s)) + " por persona"}`}
                            onClick={() => pickSeat(s, { toggle: true, fly: false })}
                          >
                            {l}
                          </button>
                        </span>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        <aside className="bm-side" ref={step === "seats" ? panel : undefined} aria-label="Tu reserva">
          {note ? (
            <div className="bm-note" role="status">
              <p>{note.text}</p>
              {note.switchTo && out && out.left[note.switchTo] >= pax ? (
                <button
                  type="button"
                  className="bm-ghost bm-ghost--sm"
                  onClick={() => {
                    setFam(note.switchTo as Fam);
                    setNote(null);
                  }}
                >
                  Cambiar a {FAM[note.switchTo].name}
                </button>
              ) : null}
            </div>
          ) : null}

          {seatFocus ? (
            <div className="bm-focus" style={zoneVar(seatFocus.zone)}>
              <p className="bm-focus__tag">Vista desde {seatFocus.window ? "la ventanilla" : seatFocus.aisle ? "el pasillo" : "el centro"}</p>
              <h3>
                Asiento {seatFocus.id} · {ZONE[seatFocus.zone].name}
              </h3>
              <p>{ZONE[seatFocus.zone].about}</p>
              <p className="bm-price">
                {usd(priceFor(seatFocus))} <small>por persona: {FAM[fam].name}, tasas y asiento</small>
              </p>
              <ul className="bm-ticks">
                {FAM[fam].services.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <div className="bm-focus__acts">
                {selected.includes(seatFocus.id) ? (
                  <button type="button" className="bm-ghost" onClick={() => removeSeat(seatFocus.id)}>
                    Quitar de la reserva
                  </button>
                ) : (
                  <button type="button" className="bm-ghost" onClick={() => pickSeat(seatFocus, { toggle: false, fly: false })}>
                    Añadir a la reserva
                  </button>
                )}
                <button type="button" className="bm-back" onClick={toMap}>
                  Volver al mapa
                </button>
              </div>
            </div>
          ) : zoneFocus ? (
            <div className="bm-focus" style={zoneVar(zoneFocus.key)}>
              <p className="bm-focus__tag">
                Filas {zoneFocus.rows[0]} a {zoneFocus.rows[1]}
              </p>
              <h3>{zoneFocus.name}</h3>
              <p>{zoneFocus.about}</p>
              {cabinOk(fam, zoneFocus.rows[0]) ? (
                <p className="bm-price">
                  {usd(r2(famPrice + seatPrice(fam, zoneFocus.rows[0])))} <small>por persona con {FAM[fam].name}</small>
                </p>
              ) : (
                <p>Esta zona va con {zoneFocus.key === "biz" ? "la tarifa Flex BC" : "las tarifas de economía"}.</p>
              )}
              <p>
                Asiento: {seatPrice(fam, zoneFocus.rows[0]) ? usd(seatPrice(fam, zoneFocus.rows[0])) : "sin cargo"} ·{" "}
                {seats.filter((s) => s.zone === zoneFocus.key && !taken.has(s.id)).length} libres.
              </p>
              <div className="bm-focus__acts">
                <button type="button" className="bm-back" onClick={toMap}>
                  Volver al mapa
                </button>
              </div>
            </div>
          ) : (
            <p className="bm-hint">Pasa el cursor o toca una zona para ver precios. Toca un asiento para sentarte en él y verlo desde adentro.</p>
          )}

          <div className="bm-cart">
            <h3>Tu reserva</h3>
            {selSeats.length === 0 ? (
              <p className="bm-muted">Aún no eliges asientos. Elige {pax} o usa «Mejor disponible».</p>
            ) : (
              <ul className="bm-cart__list">
                {selSeats.map((s) => (
                  <li key={s.id} style={zoneVar(s.zone)}>
                    <div>
                      <b>
                        {s.id} · {FAM[fam].name}
                      </b>
                      <small>
                        Tarifa {usd(r2(famPrice - tax))} · tasas {usd(tax)} · asiento {seatPrice(fam, s.row) ? usd(seatPrice(fam, s.row)) : "sin cargo"}
                      </small>
                    </div>
                    <span>{usd(priceFor(s))}</span>
                    <button type="button" aria-label={`Quitar el asiento ${s.id}`} onClick={() => removeSeat(s.id)}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {back ? (
              <p className="bm-muted">
                Regreso {fmtDay(back.date)}: {FAM[fam].name} a {usd(back.prices[fam])} por persona. Te asignamos el asiento sin cargo.
              </p>
            ) : null}
            <p className="bm-cart__total">
              <span>Total estimado</span>
              <b>{usd(estimate)}</b>
            </p>
            <button type="button" className="bm-next" onClick={goPax} disabled={selSeats.length !== pax || !out}>
              Continuar con los pasajeros
            </button>
            {selSeats.length !== pax ? (
              <p className="bm-muted">
                {selSeats.length}/{pax} asientos elegidos
              </p>
            ) : null}
          </div>
        </aside>
      </div>

      {step !== "seats" ? (
        <div className="bm-flow" ref={panel}>
          {step === "pax" ? (
            <form className="bm-form" onSubmit={submitPax} noValidate>
              <h3>Pasajeros</h3>
              <p className="bm-muted">Escribe los nombres tal como aparecen en el pasaporte. Los datos del documento los pedimos en el check-in.</p>
              {paxData.map((p, i) => (
                <fieldset key={i} className="bm-pax" style={zoneVar(selSeats[i]?.zone ?? "rear")}>
                  <legend>
                    Pasajero {i + 1} · asiento {selSeats[i]?.id}
                  </legend>
                  {(
                    [
                      ["first", "Nombre", "given-name"],
                      ["last", "Apellidos", "family-name"],
                    ] as const
                  ).map(([k, label, ac]) => (
                    <label key={k} className="bm-input">
                      <span>{label}</span>
                      <input
                        value={p[k]}
                        autoComplete={i === 0 ? ac : "off"}
                        aria-invalid={!!errors[`${i}.${k}`]}
                        onChange={(e) => setPaxData((all) => all.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))}
                      />
                      {errors[`${i}.${k}`] ? <em>{errors[`${i}.${k}`]}</em> : null}
                    </label>
                  ))}
                </fieldset>
              ))}
              <fieldset className="bm-pax">
                <legend>Contacto de la reserva</legend>
                <label className="bm-input">
                  <span>Correo electrónico</span>
                  <input type="email" autoComplete="email" value={contact.email} aria-invalid={!!errors.email} onChange={(e) => setContact((c) => ({ ...c, email: e.target.value }))} />
                  {errors.email ? <em>{errors.email}</em> : null}
                </label>
                <label className="bm-input">
                  <span>Teléfono (opcional)</span>
                  <input type="tel" autoComplete="tel" value={contact.phone} aria-invalid={!!errors.phone} onChange={(e) => setContact((c) => ({ ...c, phone: e.target.value }))} />
                  {errors.phone ? <em>{errors.phone}</em> : null}
                </label>
              </fieldset>
              <div className="bm-flow__acts">
                <button type="button" className="bm-back" onClick={() => setStep("seats")}>
                  Cambiar asientos
                </button>
                <button type="submit" className="bm-next">
                  {fam === "bc" ? "Revisar y pagar" : "Seguir al equipaje"}
                </button>
              </div>
            </form>
          ) : null}

          {step === "extras" ? (
            <div className="bm-form">
              <h3>Equipaje y servicios</h3>
              <p className="bm-muted">
                Precio por pasajero y trayecto{trip === "rt" ? "; aplica a la ida y al regreso" : ""}. Comprarlo ahora sale más barato que después.
              </p>
              {selSeats.map((s, i) => {
                const e = extras[i] ?? {};
                const opts = extrasFor(fam);
                return (
                  <fieldset key={s.id} className="bm-pax" style={zoneVar(s.zone)}>
                    <legend>
                      {paxData[i]?.first} {paxData[i]?.last} · {s.id}
                    </legend>
                    <p className="bm-muted">Tu tarifa {FAM[fam].name} incluye: {FAM[fam].services.join(", ")}.</p>
                    {opts.map((k) => {
                      const needsBag = k === "bag2" && (fam === "light" || fam === "basic") && !e.bag;
                      return (
                        <label key={k} className="bm-check">
                          <input
                            type="checkbox"
                            checked={!!e[k] && !needsBag}
                            disabled={needsBag}
                            onChange={() => setExtras((all) => all.map((x, j) => (j === i ? { ...x, [k]: !x[k] } : x)))}
                          />
                          <span>
                            {EXTRA_LABEL[k]}
                            {needsBag ? " (primero agrega la maleta de bodega)" : ""}
                          </span>
                          <b>{usd(EXTRA_P[k])}</b>
                        </label>
                      );
                    })}
                  </fieldset>
                );
              })}
              <div className="bm-flow__acts">
                <button type="button" className="bm-back" onClick={() => setStep("pax")}>
                  Volver a pasajeros
                </button>
                <button
                  type="button"
                  className="bm-next"
                  onClick={() => {
                    setStep("review");
                    void runQuote();
                    scrollPanel();
                  }}
                >
                  Revisar y pagar
                </button>
              </div>
            </div>
          ) : null}

          {step === "review" ? (
            <div className="bm-form">
              <h3>Revisa y confirma</h3>
              <div className="bm-itin">
                <div>
                  <b>{o}</b>
                  <span>{cityOf(o)}</span>
                  <small>{out?.dep}</small>
                </div>
                <div className="bm-itin__mid">
                  <span>
                    {out?.no} · {FAM[fam].name}
                  </span>
                  <span>{outDate ? fmtLong(outDate) : ""}</span>
                  <span>Asientos {selected.join(", ")}</span>
                </div>
                <div>
                  <b>{d}</b>
                  <span>{cityOf(d)}</span>
                  <small>{out?.arr}</small>
                </div>
              </div>
              {back ? (
                <p className="bm-muted">
                  Regreso: {back.no}, {fmtLong(back.date)}, sale {back.dep}. Asiento asignado sin cargo.
                </p>
              ) : null}
              {quote ? (
                <table className="bm-sum">
                  <tbody>
                    <tr>
                      <th scope="row">Tarifas ({FAM[fam].name})</th>
                      <td>{usd(r2(quote.fares - quote.taxes))}</td>
                    </tr>
                    <tr>
                      <th scope="row">Tasas e impuestos</th>
                      <td>{usd(quote.taxes)}</td>
                    </tr>
                    {quote.seats ? (
                      <tr>
                        <th scope="row">Asientos</th>
                        <td>{usd(quote.seats)}</td>
                      </tr>
                    ) : null}
                    {quote.extras ? (
                      <tr>
                        <th scope="row">Equipaje y servicios</th>
                        <td>{usd(quote.extras)}</td>
                      </tr>
                    ) : null}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row">Total</th>
                      <td>{usd(quote.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              ) : !err ? (
                <p className="bm-muted">Calculando el precio final…</p>
              ) : null}
              <div ref={legal} dangerouslySetInnerHTML={{ __html: window.BeemoLegal ? window.BeemoLegal.boxes({ refunds: true }) : "" }} />
              {err ? (
                <p className="bm-err" role="alert">
                  {err}
                </p>
              ) : null}
              <div className="bm-flow__acts">
                <button type="button" className="bm-back" onClick={() => setStep(fam === "bc" ? "pax" : "extras")}>
                  Volver
                </button>
                <button type="button" className="bm-pay" onClick={confirm} disabled={busy || !quote}>
                  {busy ? "Reservando…" : `Confirmar reserva${quote ? " por " + usd(quote.total) : ""}`}
                </button>
              </div>
            </div>
          ) : null}

          {step === "done" && result ? (
            <div className="bm-done">
              <p className="bm-focus__tag">{result.status === "confirmed" ? "Reserva confirmada" : "Tus asientos están apartados"}</p>
              <h3>
                Código de reserva <span className="bm-code">{result.pnr}</span>
              </h3>
              {result.status !== "confirmed" ? (
                <div className="bm-paybox">
                  <p>
                    Total {usd(result.total)}.
                    {result.expires
                      ? ` Te guardamos los asientos hasta el ${new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(result.expires)).replace(/\.$/, "")}.`
                      : ""}
                  </p>
                  {result.pay_url ? (
                    <a className="bm-real__cta" href={result.pay_url}>
                      Pagar ahora
                    </a>
                  ) : (
                    <p>Te escribimos a {contact.email} con las instrucciones de pago.</p>
                  )}
                </div>
              ) : null}
              <ul className="bm-passes" aria-label="Pasajeros de la reserva">
                {result.pax.map((p, i) => {
                  const l = result.legs[0];
                  return (
                    <li key={i} className="bm-pass" style={zoneVar(seatById.get(l.seats[i] ?? "")?.zone ?? "rear")}>
                      <div className="bm-pass__top">
                        <span className="bm-wordmark bm-wordmark--sm">
                          beemo<em>AIR</em>
                        </span>
                        <span>Pase de reserva</span>
                      </div>
                      <div className="bm-pass__body">
                        <dl>
                          <div>
                            <dt>Pasajero</dt>
                            <dd>
                              {p.last.toUpperCase()}/{p.first.toUpperCase()}
                            </dd>
                          </div>
                          <div>
                            <dt>Vuelo</dt>
                            <dd>{l.no}</dd>
                          </div>
                          <div>
                            <dt>Asiento</dt>
                            <dd>{l.seats[i] ?? "Por asignar"}</dd>
                          </div>
                          <div>
                            <dt>Fecha</dt>
                            <dd>{fmtDay(l.date)}</dd>
                          </div>
                          <div>
                            <dt>Embarque</dt>
                            <dd>{boarding(l.dep)}</dd>
                          </div>
                        </dl>
                        {qrs[i] ? <img src={qrs[i]} alt={`Código QR de la reserva ${result.pnr} para ${p.first}`} width={124} height={124} /> : null}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="bm-muted">La tarjeta de embarque llega con el check-in en línea, que abre 72 horas antes del vuelo. La reserva también queda en «Mi reserva».</p>
              <div className="bm-real">
                <a className="bm-close__cta" href="/#mi-reserva">
                  Ver mi reserva
                </a>
                <button type="button" className="bm-linkish" onClick={restart}>
                  Hacer otra reserva
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
    </>
  );
}
