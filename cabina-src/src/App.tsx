import { useCallback, useEffect, useState } from "react";

import { Booking } from "./booking";
import { Film, scrollToDeck } from "./film";
import { Intro } from "./intro";

export function App() {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [heroSlot, setHeroSlot] = useState<HTMLDivElement | null>(null);
  const [deckOn, setDeckOn] = useState(false);
  const onDeck = useCallback((on: boolean) => setDeckOn(on), []);
  const reserve = () => scrollToDeck();
  // un enlace a /cabina/#asientos abre directo en el avión
  useEffect(() => {
    if (!/[#&](asientos|reserva)/.test(window.location.hash)) return;
    const t = window.setTimeout(() => scrollToDeck(false), 250);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="bm-site" id="top">
      <header className="bm-nav">
        <a className="bm-wordmark bm-wordmark--nav" href="/" aria-label="Beemo Air, inicio">
          beemo<em>AIR</em>
        </a>
        <span className="bm-nav__route" aria-hidden="true">
          MIA <i /> AXM
        </span>
        <a className="bm-nav__link" href="/#mi-reserva">
          Mi reserva
        </a>
        <a
          className="bm-nav__cta"
          href="#asientos"
          onClick={(e) => {
            e.preventDefault();
            reserve();
          }}
        >
          Reserva tu asiento
        </a>
      </header>
      <Intro onSkip={reserve} />
      <main>
        <h1 className="bm-sr">Beemo Air: elige tu asiento en 3D y reserva el vuelo directo entre Miami y Armenia</h1>
        <Film onDeck={onDeck} slot={setSlot} heroSlot={setHeroSlot} />
        <Booking deckSlot={slot} deckOn={deckOn} heroSlot={heroSlot} />
      </main>
      <footer className="bm-foot">
        <p className="bm-wordmark bm-wordmark--sm">
          beemo<em>AIR</em>
        </p>
        <p>El milagro que nos une.</p>
        <nav aria-label="Enlaces">
          <a href="/">Inicio</a>
          <a href="/ayuda/">Ayuda</a>
          <a href="/terminos/">Términos</a>
          <a href="/privacidad/">Privacidad</a>
          <a href="/reembolsos/">Reembolsos</a>
          <a href="/cookies/">Cookies</a>
          <a href="mailto:management@beemoair.com">management@beemoair.com</a>
        </nav>
        <p className="bm-muted">© Beemo Air LLC</p>
      </footer>
    </div>
  );
}
