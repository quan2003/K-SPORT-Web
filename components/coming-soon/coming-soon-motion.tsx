"use client";

import { useEffect, useRef } from "react";

type RevealSpec = {
  selector: string;
  variant: "rise" | "slide-left" | "slide-right" | "scale-open" | "bar-wipe";
  staggerMs?: number;
};

const REVEAL_SPECS: RevealSpec[] = [
  { selector: ".cs-section-intro > *", variant: "rise", staggerMs: 80 },
  { selector: ".cs-feature-list article:nth-child(odd)", variant: "slide-right", staggerMs: 70 },
  { selector: ".cs-feature-list article:nth-child(even)", variant: "slide-left", staggerMs: 70 },
  { selector: ".cs-pricing-heading > *", variant: "rise", staggerMs: 75 },
  { selector: ".cs-pricing-top > p", variant: "rise", staggerMs: 0 },
  { selector: ".cs-price-table-wrap tbody tr", variant: "slide-left", staggerMs: 70 },
  { selector: ".cs-price-note", variant: "rise", staggerMs: 60 },
  { selector: ".cs-estimator", variant: "scale-open", staggerMs: 0 },
  { selector: ".cs-pricing-details-row > *", variant: "rise", staggerMs: 75 },
  { selector: ".cs-partners-head > *", variant: "rise", staggerMs: 75 },
  { selector: ".cs-partners-grid .cs-partner-card", variant: "rise", staggerMs: 85 },
  { selector: ".cs-terms-box", variant: "rise", staggerMs: 0 },
  { selector: ".cs-offer-mark", variant: "scale-open", staggerMs: 0 },
  { selector: ".cs-offer > div:last-child > *", variant: "rise", staggerMs: 70 },
  { selector: ".cs-contact > div:first-child > *", variant: "rise", staggerMs: 80 },
  { selector: ".cs-contact address > *", variant: "slide-left", staggerMs: 75 },
  { selector: ".cs-footer-wordmark span", variant: "rise", staggerMs: 95 },
  { selector: ".cs-footer-bottom", variant: "rise", staggerMs: 0 },
];

export function ComingSoonMotion() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      document.documentElement.classList.remove("cs-motion-ready");
      return;
    }

    document.documentElement.classList.add("cs-motion-ready");

    const pending = new Set<HTMLElement>();
    const initialBatch: HTMLElement[] = [];

    const reveal = (el: HTMLElement) => {
      pending.delete(el);
      if (el.dataset.csVisible === "true") return;
      el.dataset.csVisible = "true";
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          reveal(el);
          observer.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.05 }
    );

    const vh = window.innerHeight || 900;
    const seen = new WeakSet<HTMLElement>();

    for (const spec of REVEAL_SPECS) {
      const nodes = Array.from(document.querySelectorAll<HTMLElement>(spec.selector));
      nodes.forEach((node, idx) => {
        if (seen.has(node)) return;
        seen.add(node);

        // Compute per-group index when sharing a parent
        const parent = node.parentElement;
        let groupIdx = idx;
        if (parent && spec.selector.includes("article")) {
          groupIdx = Array.from(parent.children).indexOf(node);
        } else if (parent && spec.selector.includes("> *")) {
          groupIdx = Array.from(parent.children).indexOf(node);
        }

        node.dataset.csMotion = spec.variant;
        const delay = Math.min(Math.max(groupIdx, 0), 7) * (spec.staggerMs ?? 0);
        node.style.setProperty("--cs-delay", `${delay}ms`);

        const rect = node.getBoundingClientRect();
        if (rect.top < vh * 0.94 && rect.bottom > 0) {
          initialBatch.push(node);
        } else if (rect.bottom <= 0) {
          node.style.setProperty("--cs-delay", "0ms");
          reveal(node);
        } else {
          pending.add(node);
          observer.observe(node);
        }
      });
    }

    if (initialBatch.length > 0) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          initialBatch.forEach(reveal);
        });
      });
    }

    const header = document.querySelector<HTMLElement>(".cs-header");
    const hero = document.querySelector<HTMLElement>(".cs-hero");
    const scoreboard = document.querySelector<HTMLElement>(".cs-scoreboard");
    const offer = document.querySelector<HTMLElement>(".cs-offer");
    const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>(".cs-header nav a[href^='#']"));
    const navSections = navLinks
      .map((link) => {
        const id = link.getAttribute("href")?.slice(1);
        const sec = id ? document.getElementById(id) : null;
        return sec ? { link, sec } : null;
      })
      .filter((item): item is { link: HTMLAnchorElement; sec: HTMLElement } => item !== null);

    let frame = 0;
    const updateOnScroll = () => {
      frame = 0;
      const scrollY = window.scrollY;
      const viewH = window.innerHeight || 900;
      const maxScroll = Math.max(document.documentElement.scrollHeight - viewH, 1);
      const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);

      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      if (header) {
        header.classList.toggle("is-scrolled", scrollY > 18);
      }

      // Active section indicator in header nav
      let activeId = "";
      for (const { sec } of navSections) {
        const top = sec.getBoundingClientRect().top;
        if (top <= viewH * 0.42) {
          activeId = sec.id;
        }
      }
      for (const { link, sec } of navSections) {
        link.classList.toggle("is-active", sec.id === activeId);
      }

      // Reveal safety sweep on fast jump/scroll
      if (pending.size > 0) {
        for (const el of Array.from(pending)) {
          const rect = el.getBoundingClientRect();
          if (rect.top < viewH) {
            if (rect.bottom <= 0) el.style.setProperty("--cs-delay", "0ms");
            reveal(el);
            observer.unobserve(el);
          }
        }
      }

      // Smooth GPU parallax on desktop
      if (window.innerWidth >= 768) {
        if (hero && scoreboard) {
          const heroH = Math.max(hero.offsetHeight, 1);
          const ratio = Math.min(Math.max(scrollY / heroH, 0), 1);
          scoreboard.style.setProperty("--cs-ring-y", `${(ratio * 38).toFixed(1)}px`);
          scoreboard.style.setProperty("--cs-ring-rot", `${(ratio * 14).toFixed(2)}deg`);
          scoreboard.style.setProperty("--cs-panel-y", `${(ratio * -18).toFixed(1)}px`);
        }

        if (offer) {
          const rect = offer.getBoundingClientRect();
          if (rect.top < viewH && rect.bottom > 0) {
            const center = (rect.top + rect.height * 0.5 - viewH * 0.5) / viewH;
            offer.style.setProperty("--cs-offer-y", `${(center * -26).toFixed(1)}px`);
          }
        }
      }
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(updateOnScroll);
    };

    // Interactive pointer micro-parallax inside scoreboard on fine pointers
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const onPointerMove = (e: PointerEvent) => {
      if (!scoreboard) return;
      const rect = scoreboard.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        return;
      }
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      scoreboard.style.setProperty("--cs-mx", `${(nx * 18).toFixed(1)}px`);
      scoreboard.style.setProperty("--cs-my", `${(ny * 14).toFixed(1)}px`);
    };

    const onPointerLeave = () => {
      if (!scoreboard) return;
      scoreboard.style.setProperty("--cs-mx", "0px");
      scoreboard.style.setProperty("--cs-my", "0px");
    };

    updateOnScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    if (canHover && scoreboard) {
      scoreboard.addEventListener("pointermove", onPointerMove, { passive: true });
      scoreboard.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }

    return () => {
      document.documentElement.classList.remove("cs-motion-ready");
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (canHover && scoreboard) {
        scoreboard.removeEventListener("pointermove", onPointerMove);
        scoreboard.removeEventListener("pointerleave", onPointerLeave);
      }
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={progressRef} className="cs-scroll-progress" aria-hidden="true" />;
}

