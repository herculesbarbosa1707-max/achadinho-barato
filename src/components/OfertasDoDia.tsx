"use client";

import { useEffect, useState } from "react";

/** Segundos até a meia-noite local (fim real do dia; reseta todo dia). */
function secondsToMidnight(now: Date): number {
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, Math.floor((midnight.getTime() - now.getTime()) / 1000));
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Faixa "OFERTAS DO DIA" com contagem regressiva real até a meia-noite.
 * Sem urgência inventada: o relógio é o fim do dia de verdade e, ao virar
 * o dia, a contagem recomeça sozinha.
 */
export default function OfertasDoDia() {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setLeft(secondsToMidnight(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const h = left === null ? null : Math.floor(left / 3600);
  const m = left === null ? null : Math.floor((left % 3600) / 60);
  const s = left === null ? null : left % 60;

  return (
    <div className="promo-bar" role="timer" aria-label="Ofertas do dia terminam à meia-noite">
      <span className="promo-bar-title">🔥 OFERTAS DO DIA</span>
      <span className="promo-bar-sub">preços conferidos hoje, valem até a meia-noite</span>
      <span className="countdown" aria-hidden={left === null}>
        <span className="cd-box">{h === null ? "--" : pad(h)}<small>h</small></span>
        <span className="cd-sep">:</span>
        <span className="cd-box">{m === null ? "--" : pad(m)}<small>min</small></span>
        <span className="cd-sep">:</span>
        <span className="cd-box">{s === null ? "--" : pad(s)}<small>seg</small></span>
      </span>
    </div>
  );
}
