"use client";

import { useEffect, useState } from "react";
import { TaxBeamLogo } from "@/components/icons";
import { AUTH_SHOWCASE_SLIDES } from "@/constants";
import { cn } from "@/lib";

export function AuthBrandPanel() {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % AUTH_SHOWCASE_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const current = AUTH_SHOWCASE_SLIDES[slideIndex];

  return (
    <aside className="relative flex flex-col justify-between overflow-hidden bg-forest px-5 py-5 text-white sm:px-8 sm:py-7 lg:min-h-[100dvh] lg:p-12 xl:p-16">
      {/* Subtle ambient radial lime highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-lime/10 blur-3xl lg:size-96"
      />

      {/* Brand Header Row (All Viewports) */}
      <div className="relative z-10 flex items-center justify-between gap-3">
        <TaxBeamLogo darkSurface />
        <span className="shrink-0 rounded-full border border-lime/35 bg-lime/15 px-3 py-1 text-[11px] font-medium text-lime">
          Phase 1 CRM
        </span>
      </div>

      {/* Compact Mobile Hero Tagline (<md: keeps login form above the fold) */}
      <div className="relative z-10 mt-3 md:hidden">
        <p className="text-sm font-medium tracking-tight text-white">{current.headline}</p>
        <p className="mt-0.5 text-xs text-white/70">Zoom Phone • RingCentral • Client Portal</p>
      </div>

      {/* Tablet & Full Desktop Visual Card Showcase (md+ / lg+) */}
      <div className="relative z-10 hidden md:block lg:my-auto">
        <div className="mt-6 lg:mt-0 rounded-[24px] sm:rounded-[28px] border border-white/15 bg-white/8 p-5 sm:p-7 backdrop-blur-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-xs font-medium text-ink">
              <span className="size-1.5 rounded-full bg-forest" />
              Live Pipeline &amp; Calling Ready
            </span>
            <span className="text-xs text-white/75 tabular-metrics">Zoom Phone • RingCentral</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-[18px] bg-white/10 p-3 sm:p-3.5">
              <p className="text-[11px] text-white/70">Active Leads</p>
              <p className="mt-1 text-xl sm:text-2xl font-normal text-lime tabular-metrics">148</p>
            </div>
            <div className="rounded-[18px] bg-white/10 p-3 sm:p-3.5">
              <p className="text-[11px] text-white/70">Calls Today</p>
              <p className="mt-1 text-xl sm:text-2xl font-normal text-white tabular-metrics">64</p>
            </div>
            <div className="rounded-[18px] bg-white/10 p-3 sm:p-3.5">
              <p className="text-[11px] text-white/70">Converted</p>
              <p className="mt-1 text-xl sm:text-2xl font-normal text-lime tabular-metrics">38</p>
            </div>
          </div>
        </div>

        <div className="hidden lg:block">
          <h1 className="mt-8 text-3xl xl:text-[34px] font-medium tracking-tight text-white leading-tight">
            {current.headline}
          </h1>
          <p className="mt-3 max-w-lg text-sm text-white/75 leading-relaxed">{current.body}</p>

          <div className="mt-6 flex items-center gap-2">
            {AUTH_SHOWCASE_SLIDES.map((slide, idx) => (
              <button
                key={slide.headline}
                type="button"
                onClick={() => setSlideIndex(idx)}
                aria-label={`Slide ${idx + 1}`}
                className={cn(
                  "h-2 rounded-full transition-all",
                  idx === slideIndex ? "w-7 bg-lime" : "w-2 bg-white/30 hover:bg-white/50",
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <p className="relative z-10 hidden lg:block text-xs text-white/55">
        Tax Beam CRM Platform • Role-Scoped Access for Super Admin, Sales Executives &amp; Customers
      </p>
    </aside>
  );
}
