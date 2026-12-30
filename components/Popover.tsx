"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

export function Popover({
  open,
  onClose,
  align = "left",
  children,
}: {
  open: boolean;
  onClose: () => void;
  align?: "left" | "right";
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const popover = ref.current;
    if (!popover) return;

    function place() {
      const node = ref.current;
      const parent = node?.parentElement;
      if (!node || !parent) return;
      const margin = 8;
      const parentRect = parent.getBoundingClientRect();
      const nav = document.querySelector(".bottom-nav");
      const bottomLimit = nav ? nav.getBoundingClientRect().top : window.innerHeight;
      node.style.position = "fixed";
      node.style.right = "auto";
      node.style.maxHeight = `${Math.max(160, bottomLimit - margin * 2)}px`;
      const width = node.offsetWidth;
      const height = node.offsetHeight;
      let left = align === "right" ? parentRect.right - width : parentRect.left;
      let top = parentRect.bottom + 6;
      left = Math.min(Math.max(margin, left), window.innerWidth - margin - width);
      if (top + height > bottomLimit - margin) {
        top = parentRect.top - 6 - height;
      }
      top = Math.min(Math.max(margin, top), bottomLimit - margin - height);
      node.style.left = `${left}px`;
      node.style.top = `${top}px`;
    }

    place();
    const observer = new ResizeObserver(place);
    observer.observe(popover);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, align]);

  useEffect(() => {
    if (!open) return;

    function onPointer(event: MouseEvent) {
      if (!ref.current?.parentElement?.contains(event.target as Node)) {
        onClose();
      }
    }

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div ref={ref} className={`popover ${align === "right" ? "right" : ""}`} role="dialog">
      {children}
    </div>
  );
}
