import { useEffect, useRef } from "react";

const BASE = import.meta.env.BASE_URL;

/** Película que avanza con el scroll: la toma de 15 s se recorre adelante y atrás. */
export function Film({ onReserve }: { onReserve: () => void }) {
  const wrap = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const sec = wrap.current;
    const v = video.current;
    if (!sec || !v) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const src = BASE + (mobile ? "media/film-mobile.mp4" : "media/film.mp4");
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
      const r = sec.getBoundingClientRect();
      const span = sec.offsetHeight - window.innerHeight;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0;
      target = p * Math.max(0, (v.duration || 15) - 0.05);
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
  }, []);

  return (
    <section ref={wrap} className="bm-film" aria-label="Recorrido por el avión">
      <div className="bm-film__stage">
        <picture>
          <source media="(max-width: 760px)" srcSet={BASE + "media/film-mobile-poster.jpg"} />
          <img className="bm-film__poster" src={BASE + "media/film-poster.jpg"} alt="" aria-hidden="true" />
        </picture>
        <video ref={video} className="bm-film__video" muted playsInline preload="auto" aria-hidden="true" />
        <div className="bm-film__scrim" aria-hidden="true" />
      </div>
      <article className="bm-chapter">
        <div>
          <p className="bm-chapter__kicker">Miami a Armenia, directo</p>
          <h2 className="bm-chapter__title">Tu avión empieza como una promesa de papel.</h2>
          <p className="bm-chapter__body">Baja despacio y míralo tomar forma.</p>
        </div>
      </article>
      <article className="bm-chapter">
        <div>
          <h2 className="bm-chapter__title">En el hangar, listo para ti.</h2>
          <p className="bm-chapter__body">Un Boeing 737 con 150 asientos: 12 en Business y 138 en economía.</p>
        </div>
      </article>
      <article className="bm-chapter">
        <div>
          <h2 className="bm-chapter__title">Pasa adelante. Tu fila te espera.</h2>
          <p className="bm-chapter__body">3 h 35 min de Miami a Armenia, sin escalas.</p>
          <a className="bm-film-cta" href="#reserva" onClick={onReserve}>
            <span>Reserva tu asiento</span>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M12 4v14m0 0-6-6m6 6 6-6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
            </svg>
          </a>
        </div>
      </article>
    </section>
  );
}
