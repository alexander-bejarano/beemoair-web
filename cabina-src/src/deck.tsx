import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { PriceCalendar, fromPrice } from "./calendar";
import { boarding, cityOf, fmtDay, fmtLong } from "./hud";
import { BIZ_ROWS, FAM, FAMS, ZONE, cabinOk, r2, seatKind, seatPrice, usd } from "./model";
import type { Fam, Flight, Seat } from "./model";

const BASE = import.meta.env.BASE_URL;

/*
 * Posición de cada silla en el último cuadro del video (1920 × 1080).
 * La nariz apunta a la derecha: la fila 1 es la de más a la derecha y la A queda arriba.
 * Medido sobre el cuadro final; si cambia el video hay que volver a medir.
 */
const FW = 1920;
const FH = 1080;
const ECO_X = [1401, 1357, 1313, 1269, 1225, 1181, 1137, 1094, 1050, 1000, 951, 907, 863, 819, 775, 731, 688, 644, 600, 556, 512, 468, 424]; // filas 4 a 26
const ECO_Y: Record<string, number> = { A: 467, B: 493, C: 519, D: 562, E: 588, F: 614 };
const BIZ_X = [1588, 1527, 1466]; // filas 1 a 3
const BIZ_Y: Record<string, number> = { A: 474, C: 512, D: 570, F: 608 };
const ECO_W = 32;
const ECO_H = 24;
const BIZ_W = 50;
const BIZ_H = 36;
const CABIN = { x0: 330, x1: 1690, cx: 1010, cy: 540 };
const BIZ_BOX = { x: 1430, y: 448, w: 190, h: 186 };

export function seatGeom(s: Seat) {
  const biz = s.row <= BIZ_ROWS;
  const x = biz ? BIZ_X[s.row - 1] : ECO_X[s.row - 4];
  const y = biz ? BIZ_Y[s.letter] : ECO_Y[s.letter];
  const w = biz ? BIZ_W : ECO_W;
  const h = biz ? BIZ_H : ECO_H;
  return { x, y, w, h };
}

interface View {
  w: number;
  h: number;
  portrait: boolean;
}
interface Cam {
  k: number;
  fx: number;
  fy: number;
}

export interface DeckProps {
  on: boolean;
  seats: Seat[];
  taken: Set<string>;
  selected: string[];
  pax: number;
  setPax: (n: number) => void;
  fam: Fam;
  setFam: (f: Fam) => void;
  route: string;
  setRoute: (r: string) => void;
  outs: Flight[] | null;
  outDate: string | null;
  setOutDate: (d: string) => void;
  out: Flight | null;
  onReserve: (s: Seat, fam: Fam) => void;
  onRemove: (id: string) => void;
  onBest: () => void;
  onContinue: () => void;
  estimate: number;
}

export function Deck(p: DeckProps) {
  const { on, seats, taken, selected, fam, out, pax } = p;
  const viewRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ w: 1280, h: 800, portrait: false });
  const [cam, setCam] = useState<Cam>({ k: 1, fx: FW / 2, fy: FH / 2 });
  const [settled, setSettled] = useState(false);
  const [hover, setHover] = useState<{ seat: Seat; rect: DOMRect } | null>(null);
  const [bizHot, setBizHot] = useState(false);
  const [open, setOpen] = useState<Seat | null>(null);
  const [barOpen, setBarOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);
  const [flash, setFlash] = useState("");
  const coarse = useMemo(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches, []);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useLayoutEffect(() => {
    const el = viewRef.current;
    if (!el) return;
    const read = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      setView({ w, h, portrait: h > w && w < 900 });
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // al activarse, el cuadro queda igual al video; en el teléfono luego gira a vertical
  useEffect(() => {
    if (!on) {
      setSettled(false);
      setOpen(null);
      setCam({ k: 1, fx: FW / 2, fy: FH / 2 });
      return;
    }
    const t = window.setTimeout(() => setSettled(true), reduced ? 0 : 60);
    return () => window.clearTimeout(t);
  }, [on, reduced]);

  const vertical = view.portrait && settled;
  const base = useMemo(() => {
    if (!vertical) {
      // igual que object-fit: cover del video
      return { s: Math.max(view.w / FW, view.h / FH), rot: 0, cx: view.w / 2, cy: view.h / 2, fx: FW / 2, fy: FH / 2 };
    }
    const top = 128;
    const bottom = 132;
    const avail = Math.max(240, view.h - top - bottom);
    return { s: avail / (CABIN.x1 - CABIN.x0), rot: -90, cx: view.w / 2, cy: top + avail / 2, fx: CABIN.cx, fy: CABIN.cy };
  }, [view, vertical]);
  // antes de girar en el teléfono, el cuadro va igual que en el video (ancho completo)
  const pre = view.portrait && !settled ? { s: view.w / FW, rot: 0, cx: view.w / 2, cy: view.h / 2, fx: FW / 2, fy: FH / 2 } : null;
  const b = pre ?? base;
  const k = cam.k;
  const fx = k === 1 ? b.fx : cam.fx;
  const fy = k === 1 ? b.fy : cam.fy;
  const stageStyle: CSSProperties = {
    transform: `translate(${b.cx}px, ${b.cy}px) rotate(${b.rot}deg) scale(${b.s * k}) translate(${-fx}px, ${-fy}px)`,
  };
  const px = b.s * k; // píxeles de pantalla por píxel del cuadro

  const zoomTo = useCallback((x: number, y: number, kk: number) => setCam({ k: kk, fx: x, fy: y }), []);
  const resetCam = () => setCam({ k: 1, fx: FW / 2, fy: FH / 2 });

  const famPrice = out ? out.prices[fam] : 0;
  const fpDay = out ? fromPrice(out, pax) : null;
  const tax = out ? out.tax : 109.75;
  const priceOf = (s: Seat, f: Fam = fam) => (out ? r2(out.prices[f] + seatPrice(f, s.row)) : 0);
  const bizFree = seats.filter((s) => s.row <= BIZ_ROWS && !taken.has(s.id)).length;
  const bcLeft = out ? out.left.bc : 0;
  const [o, d] = p.route.split("-");

  const choose = (s: Seat) => {
    setHover(null);
    // en el teléfono, el primer toque acerca la zona
    if (coarse && cam.k < 1.8 && px < 1.1) {
      const g = seatGeom(s);
      zoomTo(g.x, g.y, Math.min(3, 1.15 / Math.max(0.2, b.s)));
      return;
    }
    const g = seatGeom(s);
    if (!reduced) zoomTo(g.x, g.y, Math.max(cam.k, Math.min(4, 1.6 / b.s)));
    window.setTimeout(() => setOpen(s), reduced ? 0 : 420);
  };

  const reserve = (s: Seat, f: Fam) => {
    p.onReserve(s, f);
    setOpen(null);
    setFlash(`Silla ${s.id} lista`);
    window.setTimeout(() => setFlash(""), 1800);
    resetCam();
  };

  const toBusiness = () => {
    setOpen(null);
    p.setFam("bc");
    setBizHot(true);
    zoomTo(BIZ_BOX.x + BIZ_BOX.w / 2, BIZ_BOX.y + BIZ_BOX.h / 2, Math.min(3.2, 1.9 / b.s));
    window.setTimeout(() => setBizHot(false), 2600);
  };

  // Esc cierra la vista de la silla
  useEffect(() => {
    if (!open) return;
    const k2 = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(null);
        resetCam();
      }
    };
    window.addEventListener("keydown", k2);
    return () => window.removeEventListener("keydown", k2);
  }, [open]);

  const selSet = new Set(selected);
  const done = selected.length === pax;
  const tipSeat = hover?.seat;

  return (
    <div className="bm-deck" data-on={on || undefined} data-vertical={vertical || undefined} aria-hidden={!on}>
      <div className="bm-deck__view" ref={viewRef}>
        <div className="bm-deck__stage" style={stageStyle} data-anim={!reduced || undefined}>
          <img className="bm-deck__img" src={BASE + "media/plane.jpg?v=1"} alt="" width={FW} height={FH} draggable={false} />
          <div className="bm-deck__biz" data-hot={bizHot || (tipSeat && tipSeat.row <= BIZ_ROWS) || undefined} style={{ left: BIZ_BOX.x, top: BIZ_BOX.y, width: BIZ_BOX.w, height: BIZ_BOX.h }} />
          {seats.map((s) => {
            const g = seatGeom(s);
            const isTaken = taken.has(s.id);
            const other = !cabinOk(fam, s.row);
            const state = selSet.has(s.id) ? "sel" : isTaken ? "taken" : other ? "other" : "free";
            return (
              <button
                key={s.id}
                type="button"
                className="bm-seat"
                data-state={state}
                data-biz={s.row <= BIZ_ROWS || undefined}
                tabIndex={on ? 0 : -1}
                style={{ left: g.x - g.w / 2, top: g.y - g.h / 2, width: g.w, height: g.h }}
                aria-label={`Silla ${s.id}, ${ZONE[s.zone].name}, ${seatKind(s)}, ${
                  isTaken ? "ocupada" : selSet.has(s.id) ? "elegida" : other ? (s.row <= BIZ_ROWS ? "Business con Flex BC" : "economía") : usd(priceOf(s)) + " por persona"
                }`}
                onMouseEnter={(e) => !coarse && setHover({ seat: s, rect: e.currentTarget.getBoundingClientRect() })}
                onMouseLeave={() => setHover(null)}
                onFocus={(e) => !coarse && setHover({ seat: s, rect: e.currentTarget.getBoundingClientRect() })}
                onBlur={() => setHover(null)}
                onClick={() => choose(s)}
              />
            );
          })}
        </div>
      </div>

      {/* tarifas, fecha y pasajeros, sobre el avión */}
      <div className="bm-deck__bar" data-open={barOpen || undefined}>
        <button type="button" className="bm-deck__bartoggle" aria-expanded={barOpen} onClick={() => setBarOpen((v) => !v)}>
          <span>
            {FAM[fam].name} · {pax} {pax === 1 ? "pasajero" : "pasajeros"}
            {p.outDate ? ` · ${fmtDay(p.outDate)}` : ""}
          </span>
          <b>Cambiar</b>
        </button>
        <div className="bm-deck__barbody">
          <div className="bm-deck__grid">
            <label className="bm-hs__field">
              <span className="bm-hs__lbl">Ruta</span>
              <select value={p.route} onChange={(e) => p.setRoute(e.target.value)}>
                {[p.route, p.route.split("-").reverse().join("-")].map((r) => (
                  <option key={r} value={r}>
                    {r.replace("-", " → ")}
                  </option>
                ))}
              </select>
              <span className="bm-hs__sub">{out ? `${cityOf(o)} a ${cityOf(d)} · ${out.no} · ${out.dep}` : " "}</span>
            </label>
            <div className="bm-hs__field">
              <span className="bm-hs__lbl" id="bm-dk-date">
                Fecha
              </span>
              <button
                type="button"
                className="bm-hs__btn"
                aria-labelledby="bm-dk-date"
                aria-expanded={calOpen}
                disabled={!p.outs?.length}
                onClick={() => setCalOpen((v) => !v)}
              >
                {p.outDate ? fmtDay(p.outDate) : "Buscando…"}
              </button>
              <span className="bm-hs__sub bm-hs__price">{fpDay ? `desde ${usd(fpDay.price)}` : out ? "Agotado" : " "}</span>
            </div>
            <div className="bm-hs__field">
              <span className="bm-hs__lbl" id="bm-dk-pax">
                Pasajeros
              </span>
              <div className="bm-hs__pax" role="group" aria-labelledby="bm-dk-pax">
                <button type="button" aria-label="Quitar un pasajero" onClick={() => p.setPax(Math.max(1, pax - 1))} disabled={pax <= 1}>
                  −
                </button>
                <output aria-live="polite">{pax}</output>
                <button type="button" aria-label="Agregar un pasajero" onClick={() => p.setPax(Math.min(6, pax + 1))} disabled={pax >= 6}>
                  +
                </button>
              </div>
              <span className="bm-hs__sub">{pax === 1 ? "adulto" : "adultos"}</span>
            </div>
            <button type="button" className="bm-deck__best" onClick={p.onBest} disabled={!out}>
              <span>Mejor disponible</span>
              <small>sillas juntas al mejor precio</small>
            </button>
          </div>
          {calOpen && p.outs?.length ? (
            <PriceCalendar
              label="Fecha"
              flights={p.outs}
              selected={p.outDate}
              pax={pax}
              onPick={p.setOutDate}
              onClose={() => setCalOpen(false)}
            />
          ) : null}
          <div className="bm-deck__fams" role="radiogroup" aria-label="Tarifa">
            {FAMS.map((f) => {
              const left = out ? out.left[f.key] : 0;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="radio"
                  aria-checked={fam === f.key}
                  disabled={!out || left < pax}
                  onClick={() => {
                    p.setFam(f.key);
                    if (f.key === "bc") toBusiness();
                  }}
                >
                  <b>{f.name}</b>
                  <span>{out ? usd(out.prices[f.key]) : "--"}</span>
                  <small>{!out ? " " : left < pax ? "Agotada" : left <= 10 ? `Quedan ${left}` : f.key === "bc" ? "Business" : "Economía"}</small>
                </button>
              );
            })}
          </div>
          <p className="bm-deck__fine">Precio por persona y trayecto, con tasas. La silla puede tener un cargo según la zona.</p>
        </div>
      </div>

      {/* tarjeta al pasar por una silla */}
      {tipSeat && hover && !open ? (
        <div
          className="bm-deck__tip"
          role="status"
          style={{ left: Math.min(view.w - 250, Math.max(10, hover.rect.left + hover.rect.width / 2 - 120)), top: Math.max(70, hover.rect.top - 104) }}
        >
          <div>
            <small>
              {ZONE[tipSeat.zone].name} · fila {tipSeat.row} · {seatKind(tipSeat)}
            </small>
            <b>Silla {tipSeat.id}</b>
            <em data-ok={!taken.has(tipSeat.id) || undefined}>{taken.has(tipSeat.id) ? "Ocupada" : selSet.has(tipSeat.id) ? "Elegida" : "Disponible"}</em>
          </div>
          <div className="bm-deck__tipprice">
            <small>USD</small>
            <b>{tipSeat.row <= BIZ_ROWS && fam !== "bc" ? usd(priceOf(tipSeat, "bc")) : cabinOk(fam, tipSeat.row) ? usd(priceOf(tipSeat)) : "—"}</b>
          </div>
        </div>
      ) : null}
      {bizHot && on && !open ? (
        <div className="bm-deck__ztag" role="status">
          <b>Business</b> · quedan {Math.min(bizFree, bcLeft)} de 12 · {out ? usd(out.prices.bc) : "--"} por persona
        </div>
      ) : null}

      <div className="bm-deck__zoom" role="group" aria-label="Controles del avión">
        <button type="button" aria-label="Acercar" onClick={() => setCam((c) => ({ k: Math.min(4, (c.k === 1 ? 1 : c.k) * 1.5), fx: c.k === 1 ? b.fx : c.fx, fy: c.k === 1 ? b.fy : c.fy }))}>
          +
        </button>
        <button type="button" aria-label="Alejar" onClick={() => setCam((c) => (c.k / 1.5 <= 1.05 ? { k: 1, fx: FW / 2, fy: FH / 2 } : { ...c, k: c.k / 1.5 }))}>
          −
        </button>
        <button type="button" className="bm-deck__all" onClick={resetCam} disabled={cam.k === 1}>
          Ver todo
        </button>
      </div>

      {/* tus sillas y continuar */}
      <div className="bm-deck__cart" data-done={done || undefined}>
        <div className="bm-deck__chips">
          {selected.length ? (
            selected.map((id) => (
              <span key={id} className="bm-chip">
                {id}
                <button type="button" aria-label={`Quitar la silla ${id}`} onClick={() => p.onRemove(id)}>
                  ×
                </button>
              </span>
            ))
          ) : (
            <span className="bm-deck__hint">{coarse ? "Toca una zona para acercarte y luego tu silla." : "Pasa el cursor por las sillas y haz clic en la tuya."}</span>
          )}
        </div>
        <div className="bm-deck__sum">
          <small>
            {selected.length}/{pax} {pax === 1 ? "silla" : "sillas"} · total estimado
          </small>
          <b>{usd(p.estimate)}</b>
        </div>
        <button type="button" className="bm-deck__go" disabled={!done || !out} onClick={p.onContinue}>
          Continuar con los pasajeros
        </button>
      </div>
      {flash ? (
        <div className="bm-deck__flash" role="status">
          {flash}
        </div>
      ) : null}

      {/* vista desde la silla, con la tarjeta */}
      {open && out ? (
        <SeatView
          seat={open}
          fam={fam}
          out={out}
          o={o}
          d={d}
          date={p.outDate}
          taken={taken.has(open.id)}
          chosen={selSet.has(open.id)}
          canBiz={bcLeft >= pax && bizFree >= pax}
          famPrice={famPrice}
          tax={tax}
          onReserve={reserve}
          onBusiness={toBusiness}
          onClose={() => {
            setOpen(null);
            resetCam();
          }}
        />
      ) : null}
    </div>
  );
}

function SeatView(props: {
  seat: Seat;
  fam: Fam;
  out: Flight;
  o: string;
  d: string;
  date: string | null;
  taken: boolean;
  chosen: boolean;
  canBiz: boolean;
  famPrice: number;
  tax: number;
  onReserve: (s: Seat, f: Fam) => void;
  onBusiness: () => void;
  onClose: () => void;
}) {
  const { seat: s, fam, out } = props;
  const biz = s.row <= BIZ_ROWS;
  // la silla de Business va con Flex BC; la de economía, con la tarifa elegida (o Classic si venía de Flex BC)
  const useFam: Fam = biz ? "bc" : fam === "bc" ? "classic" : fam;
  const price = r2(out.prices[useFam] + seatPrice(useFam, s.row));
  const seatFee = seatPrice(useFam, s.row);
  const switching = useFam !== fam;
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => btn.current?.focus(), []);

  return (
    <div className="bm-view" role="dialog" aria-modal="true" aria-label={`Vista desde la silla ${s.id}`}>
      <img className="bm-view__bg" src={BASE + (biz ? "media/ventana-bc.jpg?v=1" : "media/ventana.jpg?v=1")} alt={biz ? "Vista por la ventanilla desde Business" : "Vista por la ventanilla desde economía"} onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
      <div className="bm-view__shade" />
      <div className="bm-view__card">
        <div className="bm-pass2">
          <header>
            <span className="bm-wordmark bm-wordmark--sm">
              beemo<em>AIR</em>
            </span>
            <span>{biz ? "Business Class" : ZONE[s.zone].name}</span>
          </header>
          <div className="bm-pass2__main">
            <div className="bm-pass2__route">
              <div>
                <b>{props.o}</b>
                <small>{cityOf(props.o)}</small>
                <span>{out.dep}</span>
              </div>
              <i aria-hidden="true" />
              <div>
                <b>{props.d}</b>
                <small>{cityOf(props.d)}</small>
                <span>{out.arr}</span>
              </div>
            </div>
            <dl>
              <div>
                <dt>Vuelo</dt>
                <dd>{out.no}</dd>
              </div>
              <div>
                <dt>Fecha</dt>
                <dd>{props.date ? fmtLong(props.date) : ""}</dd>
              </div>
              <div>
                <dt>Embarque</dt>
                <dd>{boarding(out.dep)}</dd>
              </div>
              <div>
                <dt>Silla</dt>
                <dd className="bm-pass2__seat">{s.id}</dd>
              </div>
            </dl>
          </div>
          <aside className="bm-pass2__stub">
            <small>Silla</small>
            <b>{s.id}</b>
            <em data-ok={!props.taken || undefined}>{props.taken ? "Ocupada" : props.chosen ? "Ya es tuya" : "Disponible"}</em>
            <small>USD</small>
            <strong>{usd(price).replace("US$", "")}</strong>
            <small>
              {FAM[useFam].name}
              {seatFee ? ` + silla ${usd(seatFee)}` : ""}
            </small>
          </aside>
        </div>
        <p className="bm-view__kind">
          {seatKind(s)} · fila {s.row} · por persona, con tasas
        </p>
        <div className="bm-view__acts">
          {props.taken ? (
            <button ref={btn} type="button" className="bm-view__main" onClick={props.onClose}>
              Escoger otra silla
            </button>
          ) : (
            <button ref={btn} type="button" className="bm-view__main" onClick={() => props.onReserve(s, useFam)}>
              {props.chosen ? `Mantener la silla ${s.id}` : switching ? `Reservar ${s.id} con ${FAM[useFam].name}` : `Reservar la silla ${s.id}`}
            </button>
          )}
          {!biz && props.canBiz ? (
            <>
              <span className="bm-view__or">¿Quieres más espacio?</span>
              <button type="button" className="bm-view__up" onClick={props.onBusiness}>
                Pasa a Business
              </button>
            </>
          ) : null}
        </div>
        <button type="button" className="bm-view__back" onClick={props.onClose}>
          Volver al avión
        </button>
      </div>
    </div>
  );
}
