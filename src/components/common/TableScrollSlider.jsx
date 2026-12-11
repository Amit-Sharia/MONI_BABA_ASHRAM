import React, { useState, useEffect, useRef, useCallback } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, ArrowLeftRight } from "lucide-react";

/**
 * TableScrollSlider - Provides an interactive dual top slider & scrollbar
 * synchronized with wide data tables.
 */
export const TableScrollSlider = ({ targetRef, title = "Horizontal Table Pan" }) => {
  const [canScroll, setCanScroll] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [clientWidth, setClientWidth] = useState(0);
  const topScrollTrackRef = useRef(null);
  const isSyncingRef = useRef(false);

  const measure = useCallback(() => {
    const el = targetRef?.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 4;
    setCanScroll(hasOverflow);
    setScrollWidth(el.scrollWidth);
    setClientWidth(el.clientWidth);

    const maxScroll = el.scrollWidth - el.clientWidth;
    const progress = maxScroll > 0 ? (el.scrollLeft / maxScroll) * 100 : 0;
    setScrollProgress(Math.min(100, Math.max(0, progress)));
  }, [targetRef]);

  // Keep synced on target scroll
  useEffect(() => {
    const el = targetRef?.current;
    if (!el) return;

    const handleTargetScroll = () => {
      if (isSyncingRef.current) return;
      const maxScroll = el.scrollWidth - el.clientWidth;
      const progress = maxScroll > 0 ? (el.scrollLeft / maxScroll) * 100 : 0;
      setScrollProgress(Math.min(100, Math.max(0, progress)));

      if (topScrollTrackRef.current) {
        isSyncingRef.current = true;
        topScrollTrackRef.current.scrollLeft = el.scrollLeft;
        requestAnimationFrame(() => { isSyncingRef.current = false; });
      }
    };

    el.addEventListener("scroll", handleTargetScroll, { passive: true });
    window.addEventListener("resize", measure);
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    measure();

    return () => {
      el.removeEventListener("scroll", handleTargetScroll);
      window.removeEventListener("resize", measure);
      ro.disconnect();
    };
  }, [targetRef, measure]);

  // Handle top scrollbar track scroll
  const handleTopTrackScroll = () => {
    if (isSyncingRef.current || !targetRef?.current || !topScrollTrackRef.current) return;
    isSyncingRef.current = true;
    targetRef.current.scrollLeft = topScrollTrackRef.current.scrollLeft;
    const maxScroll = targetRef.current.scrollWidth - targetRef.current.clientWidth;
    const progress = maxScroll > 0 ? (targetRef.current.scrollLeft / maxScroll) * 100 : 0;
    setScrollProgress(Math.min(100, Math.max(0, progress)));
    requestAnimationFrame(() => { isSyncingRef.current = false; });
  };

  // Handle range slider drag
  const handleSliderChange = (e) => {
    const percent = parseFloat(e.target.value);
    setScrollProgress(percent);
    const el = targetRef?.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const newLeft = (percent / 100) * maxScroll;
    el.scrollTo({ left: newLeft, behavior: "auto" });
    if (topScrollTrackRef.current) {
      topScrollTrackRef.current.scrollLeft = newLeft;
    }
  };

  const handleStep = (direction) => {
    const el = targetRef?.current;
    if (!el) return;
    const stepSize = Math.max(160, el.clientWidth * 0.35);
    const targetLeft = direction === "left" ? el.scrollLeft - stepSize : el.scrollLeft + stepSize;
    el.scrollTo({ left: targetLeft, behavior: "smooth" });
  };

  if (!canScroll) return null;

  return (
    <div className="mb-2 p-2 sm:p-2.5 bg-gradient-to-r from-orange-50/80 via-white to-orange-50/80 rounded-xl border border-orange-200/90 shadow-2xs space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-bold text-gray-700">
          <ArrowLeftRight className="w-3.5 h-3.5 text-orange-600 animate-pulse" />
          <span className="text-[11px] sm:text-xs">{title}</span>
          <span className="text-[10px] text-orange-700 bg-orange-100/90 px-1.5 py-0.5 rounded-md font-semibold">
            Slide to pan all columns
          </span>
        </div>

        {/* Quick Stepper Buttons */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => handleStep("left")}
            disabled={scrollProgress <= 1}
            title="Pan Left"
            className="p-1 rounded-lg border border-gray-200 bg-white hover:bg-orange-50 disabled:opacity-30 disabled:hover:bg-white text-gray-700 transition-colors cursor-pointer shadow-2xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          
          <span className="text-[10px] font-mono font-bold text-gray-500 w-9 text-center">
            {Math.round(scrollProgress)}%
          </span>

          <button
            type="button"
            onClick={() => handleStep("right")}
            disabled={scrollProgress >= 99}
            title="Pan Right"
            className="p-1 rounded-lg border border-gray-200 bg-white hover:bg-orange-50 disabled:opacity-30 disabled:hover:bg-white text-gray-700 transition-colors cursor-pointer shadow-2xs"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Range Slider */}
      <div className="flex items-center gap-2">
        <input
          type="range"
          min="0"
          max="100"
          step="0.5"
          value={scrollProgress}
          onChange={handleSliderChange}
          aria-label="Table horizontal slider"
          className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-600 focus:outline-none"
        />
      </div>

      {/* Top Synchronized Scroll Track */}
      <div
        ref={topScrollTrackRef}
        onScroll={handleTopTrackScroll}
        className="overflow-x-auto overflow-y-hidden h-2.5 rounded-full bg-orange-100/60 border border-orange-200/50 cursor-ew-resize"
        title="Top table scrollbar"
      >
        <div style={{ width: `${scrollWidth}px` }} className="h-full pointer-events-none" />
      </div>
    </div>
  );
};

export default TableScrollSlider;
