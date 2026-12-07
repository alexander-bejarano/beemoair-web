import { useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

/** Película que avanza con el scroll: la toma de 15 s se recorre adelante y atrás. */
/** Lleva la página al final de la película, donde el avión queda quieto para escoger silla. */
export function scrollToDeck(smooth = true) {
  const f = document.querySelector<HTMLElement>(".bm-film");
  if (!f) return;
  const top = f.getBoundingClientRect().top + window.scrollY + f.offsetHeight - window.innerHeight;
  window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
}

// La película avanza hasta VEND del recorrido; desde DON el cuadro final se vuelve el mapa de sillas.
const VEND = 0.8;
const DON = 0.83;

export function Film({ onReserve, onDeck, slot }: { onReserve: () => void; onDeck: (on: boolean) => void; slot: (el: HTMLDivElement | null) => void }) {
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
    <section ref={wrap} className="bm-film" aria-label="Recorrido por el avión">
      <div className="bm-film__stage">
        <picture>
          <source media="(max-width: 760px)" srcSet={BASE + "media/film-mobile-poster.jpg?v=2"} />
          <img className="bm-film__poster" src={BASE + "media/film-poster.jpg?v=2"} alt="" aria-hidden="true" />
        </picture>
        <video ref={video} className="bm-film__video" muted playsInline preload="auto" aria-hidden="true" />
        <div className="bm-film__scrim" aria-hidden="true" />
        <div className="bm-film__deck" ref={slot} />
      </div>
      <article className="bm-chapter">
        <div>
          <p className="bm-chapter__kicker">Miami a Armenia, directo</p>
          <h2 className="bm-chapter__title">Miami y Armenia, a 3 h 35 min.</h2>
          <p className="bm-chapter__body">Baja despacio: el vuelo te lleva hasta tu silla.</p>
        </div>
      </article>
      <article className="bm-chapter">
        <div>
          <h2 className="bm-chapter__title">Un giro y lo ves desde arriba.</h2>
          <p className="bm-chapter__body">Nuestro Boeing 737 MAX, con 150 sillas.</p>
        </div>
      </article>
      <article className="bm-chapter">
        <div>
          <h2 className="bm-chapter__title">Se abre el techo. Escoge tu silla.</h2>
          <p className="bm-chapter__body">12 en Business, adelante, y 138 en economía.</p>
          <a
            className="bm-film-cta"
            href="#asientos"
            onClick={(e) => {
              e.preventDefault();
              onReserve();
            }}
          >
            <span>Reserva tu asiento</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 4v14m0 0-6-6m6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </a>
        </div>
      </article>
      <div className="bm-film__hold" id="asientos" aria-hidden="true" />
    </section>
  );
}
