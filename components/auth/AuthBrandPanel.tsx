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
    <div className="flex flex-col justify-between bg-forest p-6 text-white sm:p-8 lg:p-12 xl:p-16">
      <div className="flex items-center justify-between gap-3">
        <TaxBeamLogo darkSurface />
        <span className="rounded-full border border-lime/35 bg-lime/15 px-3 py-1 text-[11px] font-medium text-lime">
          Phase 1 CRM
        </span>
      </div>

      {/* Central Tax Beam Visual Card matching Unified LMS Split Login */}
      <div className="my-8 lg:my-auto">
        <div className="rounded-[24px] sm:rounded-[28px] border border-white/15 bg-white/8 p-5 sm:p-7 backdrop-blur-sm">
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-lime px-3 py-1 text-xs font-medium text-ink">
              <span className="size-1.5 rounded-full bg-forest" />
              Live Pipeline &amp; Calling Ready
            </span>
            <span className="text-xs text-white/70 tabular-metrics">Zoom Phone • RingCentral</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-[18px] bg-white/10 p-3">
              <p className="text-[11px] text-white/70">Active Leads</p>
              <p className="mt-1 text-lg sm:text-2xl font-normal text-lime tabular-metrics">148</p>
            </div>
            <div className="rounded-[18px] bg-white/10 p-3">
              <p className="text-[11px] text-white/70">Calls Today</p>
              <p className="mt-1 text-lg sm:text-2xl font-normal text-white tabular-metrics">64</p>
            </div>
            <div className="rounded-[18px] bg-white/10 p-3">
              <p className="text-[11px] text-white/70">Converted</p>
              <p className="mt-1 text-lg sm:text-2xl font-normal text-lime tabular-metrics">38</p>
            </div>
          </div>
        </div>

        <h1 className="mt-7 text-2xl sm:text-3xl font-medium tracking-tight text-white">{current.headline}</h1>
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

      <p className="hidden lg:block text-xs text-white/55">
        Tax Beam CRM Platform • Role-Scoped Access for Super Admin, Sales Executives &amp; Customers
      </p>
    </div>
  );
}
