import type { FormEvent } from "react";

import { PriceCalendar, fromPrice } from "./calendar";
import { cityOf, fmtDay } from "./hud";
import { FAM, r2, usd } from "./model";
import type { Flight } from "./model";

/** Destinos que se venden desde Miami. Los de temporada solo vuelan en las fechas cargadas en el sistema. */
export const DESTS: { code: string; region: string; season?: string; soon?: boolean }[] = [
  { code: "AXM", region: "Eje Cafetero · todo el año" },
  { code: "BAQ", region: "Carnaval · 6 al 10 de febrero", season: "Vuelo de temporada al Carnaval de Barranquilla" },
  { code: "BGA", region: "Temporada · pronto", soon: true },
];
const CITY_EXTRA: Record<string, string> = { BGA: "Bucaramanga" };
const city = (c: string) => CITY_EXTRA[c] ?? cityOf(c);

interface Props {
  route: string;
  setRoute: (r: string) => void;
  trip: "ow" | "rt";
  setTrip: (t: "ow" | "rt") => void;
  outs: Flight[] | null;
  backs: Flight[] | null;
  out: Flight | null;
  back: Flight | null;
  outDate: string | null;
  backDate: string | null;
  setOutDate: (d: string) => void;
  setBackDate: (d: string) => void;
  pax: number;
  setPax: (n: number) => void;
  cal: "out" | "back" | null;
  setCal: (c: "out" | "back" | null) => void;
  locked: boolean;
  loadErr: string;
  onSubmit: () => void;
}

export function HeroSearch(p: Props) {
  const [o, d] = p.route.split("-");
  const dest = o === "MIA" ? d : o;
  const fromMiami = o === "MIA";
  const info = DESTS.find((x) => x.code === dest);
  const fpOut = p.out ? fromPrice(p.out, p.pax) : null;
  const fpBack = p.back ? fromPrice(p.back, p.pax) : null;
  const rt = p.trip === "rt";
  const perPax = fpOut ? r2(fpOut.price + (rt && fpBack ? fpBack.price : 0)) : 0;

  const pickDest = (code: string) => p.setRoute(fromMiami ? `MIA-${code}` : `${code}-MIA`);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    p.onSubmit();
  };

  return (
    <form className="bm-hs" aria-label="Busca tu vuelo" onSubmit={submit}>
      <div className="bm-hs__top">
        <div className="bm-hs__trip" role="group" aria-label="Tipo de viaje">
          <button type="button" aria-pressed={rt} onClick={() => p.setTrip("rt")} disabled={p.locked}>
            Ida y vuelta
          </button>
          <button type="button" aria-pressed={!rt} onClick={() => p.setTrip("ow")} disabled={p.locked}>
            Solo ida
          </button>
        </div>
        {info?.season ? <span className="bm-hs__season">{info.season}</span> : <span className="bm-hs__claim">Vuelos directos desde Miami · escoges tu silla al final</span>}
      </div>

      <div className="bm-hs__grid">
        <label className="bm-hs__field bm-hs__field--from">
          <span className="bm-hs__lbl">Desde</span>
          <select value={o} onChange={(e) => p.setRoute(e.target.value === "MIA" ? `MIA-${dest}` : `${dest}-MIA`)} disabled={p.locked}>
            <option value="MIA">Miami</option>
            <option value={dest}>{city(dest)}</option>
          </select>
          <span className="bm-hs__sub">{o === "MIA" ? "MIA · Internacional" : `${dest} · ${info?.region ?? ""}`}</span>
        </label>

        <button type="button" className="bm-hs__swap" aria-label="Invertir origen y destino" onClick={() => p.setRoute(`${d}-${o}`)} disabled={p.locked}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M7 7h13l-4-4M17 17H4l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <label className="bm-hs__field bm-hs__field--to">
          <span className="bm-hs__lbl">Hacia</span>
          {fromMiami ? (
            <select value={d} onChange={(e) => pickDest(e.target.value)} disabled={p.locked}>
              <optgroup label="Todo el año">
                {DESTS.filter((x) => !x.season && !x.soon).map((x) => (
                  <option key={x.code} value={x.code}>
                    {city(x.code)}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Temporada">
                {DESTS.filter((x) => x.season || x.soon).map((x) => (
                  <option key={x.code} value={x.code} disabled={x.soon}>
                    {x.soon ? `${city(x.code)} (pronto)` : city(x.code)}
                  </option>
                ))}
              </optgroup>
            </select>
          ) : (
            <select value="MIA" disabled>
              <option value="MIA">Miami</option>
            </select>
          )}
          <span className="bm-hs__sub">{fromMiami ? `${dest} · ${info?.region ?? ""}` : "MIA · Internacional"}</span>
        </label>

        <div className="bm-hs__field bm-hs__field--date">
          <span className="bm-hs__lbl" id="bm-hs-ida">
            Ida
          </span>
          <button
            type="button"
            className="bm-hs__btn"
            aria-labelledby="bm-hs-ida"
            aria-expanded={p.cal === "out"}
            disabled={p.locked || !p.outs?.length}
            onClick={() => p.setCal(p.cal === "out" ? null : "out")}
          >
            {p.out ? fmtDay(p.out.date) : p.outs ? "Sin vuelos" : "Buscando…"}
          </button>
          <span className="bm-hs__sub bm-hs__price">{fpOut ? `desde ${usd(fpOut.price)}` : p.out ? "Agotado" : " "}</span>
        </div>

        <div className="bm-hs__field bm-hs__field--date" data-off={!rt || undefined}>
          <span className="bm-hs__lbl" id="bm-hs-vta">
            Vuelta
          </span>
          {rt ? (
            <button
              type="button"
              className="bm-hs__btn"
              aria-labelledby="bm-hs-vta"
              aria-expanded={p.cal === "back"}
              disabled={p.locked || !p.backs?.length}
              onClick={() => p.setCal(p.cal === "back" ? null : "back")}
            >
              {p.back ? fmtDay(p.back.date) : p.backs && !p.backs.length ? "Sin regreso" : "Buscando…"}
            </button>
          ) : (
            <button type="button" className="bm-hs__btn bm-hs__btn--add" onClick={() => p.setTrip("rt")} disabled={p.locked}>
              + Regreso
            </button>
          )}
          <span className="bm-hs__sub bm-hs__price">{rt ? (fpBack ? `desde ${usd(fpBack.price)}` : p.back ? "Agotado" : " ") : "opcional"}</span>
        </div>

        <div className="bm-hs__field bm-hs__field--pax">
          <span className="bm-hs__lbl" id="bm-hs-pax">
            Pasajeros
          </span>
          <div className="bm-hs__pax" role="group" aria-labelledby="bm-hs-pax">
            <button type="button" aria-label="Quitar un pasajero" onClick={() => p.setPax(Math.max(1, p.pax - 1))} disabled={p.pax <= 1}>
              −
            </button>
            <output aria-live="polite">{p.pax}</output>
            <button type="button" aria-label="Agregar un pasajero" onClick={() => p.setPax(Math.min(6, p.pax + 1))} disabled={p.pax >= 6}>
              +
            </button>
          </div>
          <span className="bm-hs__sub">{p.pax === 1 ? "adulto" : "adultos"}</span>
        </div>

        <button type="submit" className="bm-hs__go" disabled={!p.out}>
          <span>Escoger mi silla</span>
          {fpOut ? <small>{usd(r2(perPax * p.pax))} en total</small> : null}
        </button>
      </div>

      {p.cal === "out" && p.outs?.length ? (
        <PriceCalendar label="Ida" flights={p.outs} selected={p.outDate} pax={p.pax} onPick={p.setOutDate} onClose={() => p.setCal(null)} />
      ) : null}
      {p.cal === "back" && p.backs?.length ? (
        <PriceCalendar label="Vuelta" flights={p.backs} selected={p.backDate} pax={p.pax} onPick={p.setBackDate} onClose={() => p.setCal(null)} />
      ) : null}

      <p className="bm-hs__total">
        {fpOut ? (
          <>
            <b>{usd(perPax)}</b> por persona{rt && fpBack ? " ida y vuelta" : ""}, con tasas · tarifa {FAM[fpOut.fam].name}
            <span className="bm-hs__meta"> · el equipaje lo eliges después</span>
          </>
        ) : p.loadErr ? (
          p.loadErr
        ) : (
          " "
        )}
      </p>
    </form>
  );
}
