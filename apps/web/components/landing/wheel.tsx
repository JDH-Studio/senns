"use client";

import { type ReactNode, useEffect, useRef } from "react";

const SCROLL = 0.05;
const SWIPE = 0.22;

/**
 * The cards turn by themselves in CSS. Scrolling or swiping turns them further, in either direction.
 * It is a full circle, so there is no first or last card and no end to reach.
 */
export function Wheel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0;
    let target = 0;
    let frame = 0;
    let touch: { x: number; y: number } | null = null;

    const step = () => {
      angle += (target - angle) * 0.09;
      const settled = Math.abs(target - angle) < 0.02;
      if (settled) angle = target;
      if (ref.current) ref.current.style.transform = `rotate(${angle}deg)`;
      frame = settled ? 0 : requestAnimationFrame(step);
    };
    const turn = (degrees: number) => {
      target += degrees;
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
      turn((event.deltaY + event.deltaX) * unit * SCROLL);
    };
    const onTouchStart = (event: TouchEvent) => {
      const point = event.touches[0];
      touch = point ? { x: point.clientX, y: point.clientY } : null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const point = event.touches[0];
      if (!point || !touch) return;
      // A swipe up turns the wheel the same way as scrolling down.
      turn((point.clientX - touch.x + touch.y - point.clientY) * SWIPE);
      touch = { x: point.clientX, y: point.clientY };
    };

    addEventListener("wheel", onWheel, { passive: true });
    addEventListener("touchstart", onTouchStart, { passive: true });
    addEventListener("touchmove", onTouchMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("wheel", onWheel);
      removeEventListener("touchstart", onTouchStart);
      removeEventListener("touchmove", onTouchMove);
    };
  }, []);

  return <div className="landing-wheel" aria-hidden="true"><div ref={ref}><div className="landing-spin">{children}</div></div></div>;
}
