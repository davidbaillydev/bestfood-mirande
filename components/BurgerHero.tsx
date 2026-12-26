"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { openStatus, site } from "@/lib/site";
import { LABELS } from "./burger/labels";

type Burger = ReturnType<typeof import("./burger/scene").createBurger>;

const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export default function BurgerHero() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const [chapter, setChapter] = useState(0);
  const [status, setStatus] = useState("Ouvert 7j/7, midi et soir");
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    setStatus(openStatus(new Date()));
    const section = root.current!;
    const el = canvas.current!;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let burger: Burger | undefined;
    let open = 0;
    let disposed = false;
    let stop = () => {};

    gsap.registerPlugin(ScrollTrigger);
    const trigger = calm
      ? undefined
      : ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "+=220%",
          pin: true,
          onUpdate: ({ progress }) => {
            open = ease(0.06, 0.42, progress) * (1 - ease(0.76, 0.96, progress));
            burger?.setOpen(open);
            setChapter(progress < 0.14 ? 0 : progress < 0.84 ? 1 : 2);
          },
        });

    const start = (scene: Burger) => {
      let frame = 0;
      let visible = true;
      let last = performance.now();
      const draw = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        const header = document.querySelector<HTMLElement>(".header")?.offsetHeight ?? 72;
        const [closed, opened] = section.querySelectorAll<HTMLElement>(".copy");
        scene.setInsets(header, el.clientHeight - closed.offsetTop, el.clientHeight - opened.offsetTop);
        scene.render(dt).forEach((p, i) => {
          const node = labels.current[i];
          if (!node) return;
          node.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
          node.style.opacity = String(p.opacity);
        });
      };
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop);
        if (visible) draw(now);
      };

      const resize = new ResizeObserver(() => {
        scene.resize(el.clientWidth, el.clientHeight);
        draw(performance.now());
      });
      resize.observe(el);
      const seen = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
      seen.observe(el);
      frame = requestAnimationFrame(loop);

      let lastX: number | null = null;
      const down = (e: PointerEvent) => (lastX = e.clientX);
      const move = (e: PointerEvent) => {
        if (lastX !== null) {
          scene.drag(e.clientX - lastX);
          lastX = e.clientX;
        } else if (e.pointerType === "mouse" && !calm) {
          scene.pointer(e.clientX / window.innerWidth - 0.5);
        }
      };
      const up = () => (lastX = null);
      el.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);

      return () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        seen.disconnect();
        el.removeEventListener("pointerdown", down);
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        scene.dispose();
      };
    };

    // three.js is heavy: load it once the page is already on screen.
    import("./burger/scene").then(({ createBurger }) => {
      if (disposed) return;
      try {
        burger = createBurger(el, calm);
      } catch {
        setFlat(true);
        return;
      }
      burger.setOpen(open);
      stop = start(burger);
    });

    return () => {
      disposed = true;
      trigger?.kill();
      stop();
    };
  }, []);

  const on = (index: number) => (chapter === index ? "copy is-on" : "copy");

  return (
    <section ref={root} id="top" className="hero" aria-label="Best Food Mirande">
      <p aria-hidden className="hero-word">
        BEST FOOD
      </p>
      <div aria-hidden className="hero-glow" />
      {flat ? (
        <img src="/img/about/2.webp" alt="Burger Best Food" className="hero-flat" />
      ) : (
        <canvas ref={canvas} className="hero-canvas" role="img" aria-label="Burger Triple Cheese en 3D, à faire tourner" />
      )}
      <div aria-hidden className="labels">
        {LABELS.map(([, text], i) => (
          <span key={text} ref={(node) => void (labels.current[i] = node)} className="label">
            <span>{text}</span>
          </span>
        ))}
      </div>

      <div className={on(0)}>
        <p className="eyebrow">{status}</p>
        <h1 className="headline">
          Burgers, tacos
          <br />& kebab <em>fait maison</em>
        </h1>
        <p className="lead">Au cœur de Mirande : une cuisine rapide, gourmande et généreuse.</p>
        <a href={site.order} className="cta">
          Commander en ligne
        </a>
        <p className="hint">Fais défiler, le burger s&apos;ouvre ↓</p>
      </div>
      <div className={on(1)}>
        <h2 className="headline">
          Triple Cheese,
          <br />
          <em>étage par étage</em>
        </h2>
        <p className="lead">Fais glisser le burger pour le tourner.</p>
      </div>
      <div className={on(2)}>
        <h2 className="headline">
          Prêt à <em>croquer&nbsp;?</em>
        </h2>
        <p className="lead">Commande en ligne, on prépare.</p>
        <a href={site.order} className="cta">
          Commander en ligne
        </a>
      </div>
    </section>
  );
}
