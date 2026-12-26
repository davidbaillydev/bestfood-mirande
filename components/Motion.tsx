"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

export default function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // The ordering modal locks body scroll; pause smooth scrolling while it is open.
    const lock = new MutationObserver(() =>
      document.body.style.overflow === "hidden" ? lenis.stop() : lenis.start(),
    );
    lock.observe(document.body, { attributes: true, attributeFilter: ["style"] });

    const tilt = (e: PointerEvent) => {
      for (const el of document.querySelectorAll<HTMLElement>(".tilt")) {
        const r = el.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        const x = inside ? (e.clientX - r.left) / r.width - 0.5 : 0;
        const y = inside ? (e.clientY - r.top) / r.height - 0.5 : 0;
        el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg)`;
      }
    };
    window.addEventListener("pointermove", tilt);
    return () => {
      window.removeEventListener("pointermove", tilt);
      lock.disconnect();
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);
  return null;
}
