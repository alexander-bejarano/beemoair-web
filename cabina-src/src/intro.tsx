import { useEffect, useState } from "react";

function playChime() {
  try {
    const W = window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctx = W.AudioContext || W.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [659.25, 783.99, 987.77, 1318.51].forEach((f, i) => {
      const t = ctx.currentTime + i * 0.17;
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const g = ctx.createGain();
      const g2 = ctx.createGain();
      o.type = "sine";
      o2.type = "triangle";
      o.frequency.value = f;
      o2.frequency.value = f * 2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      g2.gain.value = 0.18;
      o.connect(g);
      o2.connect(g2).connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o2.start(t);
      o.stop(t + 1.2);
      o2.stop(t + 1.2);
    });
    window.setTimeout(() => ctx.close().catch(() => undefined), 2200);
  } catch {
    /* sin audio */
  }
}

export function PaperLogo() {
  return (
    <svg className="bm-paper" viewBox="0 0 260 130" role="img" aria-label="Beemo Air">
      <g className="bm-paper__fold">
        <path d="M18 70 238 22 120 104 104 78Z" fill="#E9EEF5" />
        <path d="M104 78 238 22 92 94Z" fill="#B7C3D6" />
        <path d="M104 78 120 104 92 94Z" fill="#8E9DB5" />
      </g>
      <g className="bm-paper__jet">
        <path d="M128 8c5 0 8 5 8 13v34l92 36v12l-92-18v28l22 15v8l-30-7-30 7v-8l22-15V85l-92 18V91l92-36V21c0-8 3-13 8-13Z" fill="#E9EEF5" />
        <path d="M128 18v100" stroke="#B9E331" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function Intro({ onSkip }: { onSkip: () => void }) {
  const [open, setOpen] = useState(() => !/[#&](reserva|asientos)/.test(window.location.hash));
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="bm-intro" role="dialog" aria-modal="true" aria-labelledby="bm-intro-title">
      <div className="bm-intro__card">
        <PaperLogo />
        <p className="bm-wordmark">
          beemo<em>AIR</em>
        </p>
        <h2 id="bm-intro-title" className="bm-intro__title">
          Tu avión ya está preparando el embarque.
        </h2>
        <p className="bm-intro__text">Miami y Armenia, directo, en un Boeing 737. Baja con calma para recorrerlo y elige tu asiento al final.</p>
        <div className="bm-intro__acts">
          <button
            type="button"
            className="bm-start"
            autoFocus
            onClick={() => {
              playChime();
              setOpen(false);
            }}
          >
            Comenzar
          </button>
          <button
            type="button"
            className="bm-linkish"
            onClick={() => {
              setOpen(false);
              window.setTimeout(onSkip, 60);
            }}
          >
            Ir directo a los asientos
          </button>
        </div>
      </div>
    </div>
  );
}
