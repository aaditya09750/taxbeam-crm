"use client";

import { useEffect } from "react";

const FADE_IN_MS = 160;
const HOLD_VISIBLE_MS = 750;
const FADE_OUT_MS = 380;
const SCROLL_ACTIVE_CLASS = "tb-scrolling";

interface ScrollAnimState {
  phase: "in" | "hold" | "out";
  alpha: number;
  startAlpha: number;
  phaseStart: number;
  lastScrollAt: number;
}

export function ScrollVisibilityManager() {
  useEffect(() => {
    const activeElements = new Map<Element, ScrollAnimState>();
    let rafId: number | null = null;

    const applyAlpha = (el: Element, alpha: number) => {
      if (el instanceof HTMLElement) {
        if (alpha <= 0.005) {
          el.style.removeProperty("--tb-sb-alpha");
        } else {
          el.style.setProperty("--tb-sb-alpha", alpha.toFixed(3));
        }
      }
    };

    const tick = (now: number) => {
      for (const [el, state] of activeElements.entries()) {
        if (!el.isConnected) {
          activeElements.delete(el);
          continue;
        }

        if (state.phase === "in") {
          const t = Math.min(1, (now - state.phaseStart) / FADE_IN_MS);
          const eased = 1 - Math.pow(1 - t, 2);
          state.alpha = state.startAlpha + (1 - state.startAlpha) * eased;
          applyAlpha(el, state.alpha);
          if (t >= 1) {
            state.phase = "hold";
            state.phaseStart = now;
          }
        } else if (state.phase === "hold") {
          state.alpha = 1;
          applyAlpha(el, 1);
          if (now - state.lastScrollAt >= HOLD_VISIBLE_MS) {
            state.phase = "out";
            state.phaseStart = now;
            state.startAlpha = 1;
          }
        } else {
          const t = Math.min(1, (now - state.phaseStart) / FADE_OUT_MS);
          const eased = 1 - t * t;
          state.alpha = Math.max(0, state.startAlpha * eased);
          applyAlpha(el, state.alpha);
          if (t >= 1) {
            el.classList.remove(SCROLL_ACTIVE_CLASS);
            applyAlpha(el, 0);
            activeElements.delete(el);
          }
        }
      }

      if (activeElements.size > 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const bumpScroll = (el: Element, now: number) => {
      el.classList.add(SCROLL_ACTIVE_CLASS);
      const existing = activeElements.get(el);
      if (existing) {
        existing.lastScrollAt = now;
        if (existing.phase === "out") {
          existing.phase = "in";
          existing.startAlpha = existing.alpha;
          existing.phaseStart = now;
        }
      } else {
        activeElements.set(el, {
          phase: "in",
          alpha: 0,
          startAlpha: 0,
          phaseStart: now,
          lastScrollAt: now,
        });
      }

      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = (event: Event) => {
      const now = performance.now();
      const rawTarget = event.target;
      if (rawTarget === document || rawTarget === window) {
        bumpScroll(document.documentElement, now);
        bumpScroll(document.body, now);
        return;
      }

      if (rawTarget instanceof Element) {
        bumpScroll(rawTarget, now);
      }
    };

    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return null;
}
