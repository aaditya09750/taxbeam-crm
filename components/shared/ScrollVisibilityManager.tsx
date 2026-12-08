"use client";

import { useEffect } from "react";

const SCROLL_IDLE_DELAY_MS = 850;
const SCROLL_ACTIVE_CLASS = "tb-scrolling";

export function ScrollVisibilityManager() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();

    const handleScroll = (event: Event) => {
      const rawTarget = event.target;
      const el =
        rawTarget === document || rawTarget === window
          ? document.documentElement
          : rawTarget instanceof Element
            ? rawTarget
            : null;

      if (!el) return;

      el.classList.add(SCROLL_ACTIVE_CLASS);

      const prevTimer = timers.get(el);
      if (prevTimer !== undefined) {
        window.clearTimeout(prevTimer);
      }

      const nextTimer = window.setTimeout(() => {
        el.classList.remove(SCROLL_ACTIVE_CLASS);
        timers.delete(el);
      }, SCROLL_IDLE_DELAY_MS);

      timers.set(el, nextTimer);
    };

    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, []);

  return null;
}
