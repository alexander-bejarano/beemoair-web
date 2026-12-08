import { useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

/** Película que avanza con el scroll: la toma de 15 s se recorre adelante y atrás. */
let autoScroll = 0;
/**
 * Lleva la página al final de la película, donde el avión queda quieto para escoger silla.
 * Con smooth, recorre la película en unos segundos para que se vea el vuelo; se detiene si la
 * persona toca, usa la rueda o el teclado.
 */
export function scrollToDeck(smooth = true) {
  const f = document.querySelector<HTMLElement>(".bm-film");
  if (!f) return;
  const target = f.getBoundingClientRect().top + window.scrollY + f.offsetHeight - window.innerHeight;
  cancelAnimationFrame(autoScroll);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = window.scrollY;
  const dist = target - start;
  if (!smooth || reduced || Math.abs(dist) < 4) {
    window.scrollTo({ top: target, behavior: "instant" });
    return;
  }
  // más lejos, más tiempo, entre 1,2 y 6,5 segundos
  const dur = Math.min(6500, Math.max(1200, (Math.abs(dist) / window.innerHeight) * 950));
  const t0 = performance.now();
  const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const stop = () => {
    cancelAnimationFrame(autoScroll);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
  };
  window.addEventListener("wheel", stop, { passive: true });
  window.addEventListener("touchstart", stop, { passive: true });
  window.addEventListener("keydown", stop);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / dur);
    window.scrollTo({ top: start + dist * ease(k), behavior: "instant" });
    if (k < 1) autoScroll = requestAnimationFrame(step);
    else stop();
  };
  autoScroll = requestAnimationFrame(step);
}

// La película avanza hasta VEND del recorrido; desde DON el cuadro final se vuelve el mapa de sillas.
const VEND = 0.8;
const DON = 0.83;

export function Film({ onDeck, slot, heroSlot }: { onReserve?: () => void; onDeck: (on: boolean) => void; slot: (el: HTMLDivElement | null) => void; heroSlot: (el: HTMLDivElement | null) => void }) {
  const wrap = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const sec = wrap.current;
    const v = video.current;
    if (!sec || !v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let deck = false;
    const deckRead = () => {
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      sec.dataset.hero = p < 0.05 ? "1" : "";
      const on = p >= DON && r.bottom > window.innerHeight * 0.5;
      if (on !== deck) {
        deck = on;
        sec.dataset.deck = on ? "1" : "";
        onDeck(on);
      }
      return p;
    };
    if (reduced) {
      deckRead();
      window.addEventListener("scroll", deckRead, { passive: true });
      return () => window.removeEventListener("scroll", deckRead);
    }
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const src = BASE + (mobile ? "media/film-mobile.mp4?v=2" : "media/film.mp4?v=2");
    let url = "";
    let raf = 0;
    let alive = true;
    const ctl = new AbortController();
    fetch(src, { signal: ctl.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((b) => {
        if (!alive) return;
        url = URL.createObjectURL(new Blob([b], { type: "video/mp4" }));
        v.src = url;
        v.load();
      })
      .catch(() => undefined);

    let target = 0;
    const read = () => {
      const p = deckRead();
      target = Math.min(1, p / VEND) * Math.max(0, (v.duration || 12) - 0.05);
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (v.readyState < 1 || v.seeking) return;
      if (Math.abs(v.currentTime - target) > 0.02) v.currentTime = target;
    };
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    tick();
    return () => {
      alive = false;
      ctl.abort();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
      if (url) URL.revokeObjectURL(url);
    };
  }, [onDeck]);

  return (
    <section ref={wrap} className="bm-film" data-hero="1" aria-label="Recorrido por el avión">
      <div className="bm-film__stage">
        <picture>
          <source media="(max-width: 760px)" srcSet={BASE + "media/film-mobile-poster.jpg?v=2"} />
          <img className="bm-film__poster" src={BASE + "media/film-poster.jpg?v=2"} alt="" aria-hidden="true" />
        </picture>
        <video ref={video} className="bm-film__video" muted playsInline preload="auto" aria-hidden="true" />
        <div className="bm-film__scrim" aria-hidden="true" />
        <div className="bm-film__hero" ref={heroSlot} />
        <div className="bm-film__deck" ref={slot} />
      </div>
      {/* primer tramo sin texto: solo el avión en vuelo */}
      <div className="bm-chapter" aria-hidden="true" />
      <div className="bm-chapter" aria-hidden="true" />
      <div className="bm-chapter" aria-hidden="true" />
      <div className="bm-film__hold" id="asientos" aria-hidden="true" />
    </section>
  );
}
