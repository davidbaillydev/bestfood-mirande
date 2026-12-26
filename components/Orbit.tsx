"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { categories, offers, site } from "@/lib/site";

const STEP = 360 / categories.length;
const wrap = (n: number) => ((n % categories.length) + categories.length) % categories.length;

export default function Orbit() {
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ angle: 0, turn: 0, paused: false });
  const [active, setActive] = useState(0);

  const layout = useCallback(() => {
    const radius = Math.min((stage.current?.clientWidth ?? 800) * 0.36, 390);
    items.current.forEach((node, i) => {
      if (!node) return;
      const a = ((i * STEP + state.current.angle) * Math.PI) / 180;
      const front = (Math.cos(a) + 1) / 2;
      node.style.transform = `translate(-50%, -50%) translate3d(${Math.sin(a) * radius}px, ${(front - 1) * 56}px, ${(Math.cos(a) - 1) * radius}px)`;
      node.style.zIndex = String(Math.round(front * 100));
      node.style.opacity = String(0.3 + 0.7 * front);
    });
  }, []);

  const turnTo = useCallback(
    (turn: number) => {
      state.current.turn = turn;
      setActive(wrap(turn));
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to(state.current, { angle: -turn * STEP, duration: calm ? 0 : 0.9, ease: "power3.out", onUpdate: layout, overwrite: true });
    },
    [layout],
  );

  useEffect(() => {
    const el = stage.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = false;
    const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { threshold: 0.4 });
    seen.observe(el);
    const timer = calm ? 0 : window.setInterval(() => visible && !state.current.paused && turnTo(state.current.turn + 1), 3200);

    let startX: number | null = null;
    let startAngle = 0;
    let dragged = false;
    const down = (e: PointerEvent) => {
      startX = e.clientX;
      startAngle = state.current.angle;
      dragged = false;
      gsap.killTweensOf(state.current);
    };
    const move = (e: PointerEvent) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      state.current.angle = startAngle + dx * 0.3;
      layout();
    };
    const up = () => {
      if (startX === null) return;
      startX = null;
      if (dragged) turnTo(Math.round(-state.current.angle / STEP));
    };
    const click = (e: MouseEvent) => {
      if (dragged) e.stopPropagation();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("click", click, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("resize", layout);
    layout();
    return () => {
      clearInterval(timer);
      seen.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("click", click, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", layout);
    };
  }, [layout, turnTo]);

  const select = (i: number) => {
    let delta = wrap(i - state.current.turn);
    if (delta > categories.length / 2) delta -= categories.length;
    turnTo(state.current.turn + delta);
  };
  const pause = (value: boolean) => () => (state.current.paused = value);
  const current = categories[active];

  return (
    <section id="carte" className="section">
      <p className="eyebrow">La carte</p>
      <h2 className="title">
        Fais tourner <em>tes envies</em>
      </h2>
      <div onMouseEnter={pause(true)} onMouseLeave={pause(false)} onFocus={pause(true)} onBlur={pause(false)}>
        <div ref={stage} className="orbit" role="group" aria-label="Catégories de la carte">
          <div aria-hidden className="orbit-floor" />
          {categories.map((c, i) => (
            <button
              key={c.name}
              ref={(node) => void (items.current[i] = node)}
              type="button"
              className="orbit-item"
              aria-pressed={active === i}
              aria-label={c.name}
              onClick={() => select(i)}
            >
              <img src={c.image} alt="" draggable={false} />
            </button>
          ))}
        </div>
        <div className="orbit-info">
          <button type="button" className="arrow" aria-label="Catégorie précédente" onClick={() => turnTo(state.current.turn - 1)}>
            ←
          </button>
          <div aria-live="polite">
            <h3>{current.name}</h3>
            <p>{current.items}</p>
          </div>
          <button type="button" className="arrow" aria-label="Catégorie suivante" onClick={() => turnTo(state.current.turn + 1)}>
            →
          </button>
        </div>
        <a href={site.order} className="cta">
          Commander
        </a>
      </div>

      <div className="offers">
        {offers.map((offer) => (
          <a key={offer.name} href={site.order} className="offer tilt">
            <img src={offer.image} alt={offer.name} loading="lazy" />
            <span className="price">{offer.price}</span>
            <strong>{offer.name}</strong>
            <span>{offer.text}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
