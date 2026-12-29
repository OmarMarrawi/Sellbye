"use client";

import { useEffect } from "react";

/**
 * Scroll-reveal (progressive enhancement).
 * Adds `js-reveal` to <html> only when IntersectionObserver exists, then
 * marks every `[data-reveal]` element `.is-revealed` as it enters the
 * viewport. Without JS nothing is hidden, so content is never lost.
 * Re-runs on `key` change so each view animates in on navigation.
 */
export function useScrollReveal(
  key: unknown,
  scopeRef?: { current: HTMLElement | null },
) {
  useEffect(() => {
    const root = document.documentElement;
    if (typeof IntersectionObserver === "undefined") return;
    root.classList.add("js-reveal");

    /* Only reveal within the current view: the previous view's hidden nodes
       are still in the tree for one render and must never be revealed late. */
    const scope = scopeRef?.current ?? document;
    const nodes = Array.from(scope.querySelectorAll<HTMLElement>("[data-reveal]"));

    /* Anything already on screen shows immediately — including the case
       where the view is still loading and the cards mount a beat later.
       Anything below the fold is watched and fades up as it arrives. */
    const reveal = (node: Element) => node.classList.add("is-revealed");
    const inView = (node: Element) => {
      const r = node.getBoundingClientRect();
      return r.top < window.innerHeight * 0.95 && r.bottom > 0;
    };
    nodes.filter(inView).forEach(reveal);

    /* Runs for nodes this effect did not see at mount time (data arrives after
       the skeleton, or a whole section streams in later). */
    const adopt = (node: HTMLElement, index: number) => {
      if (node.classList.contains("is-revealed")) return;
      node.style.setProperty("--reveal-delay", `${Math.min(index, 8) * 45}ms`);
      if (inView(node)) reveal(node);
      else io.observe(node);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );

    /* Safety net: never leave a card invisible (e.g. observer never fired
       because the element mounted off-screen and the user jumped past it). */
    const failsafe = window.setInterval(() => {
      scope.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-revealed)").forEach((node) => {
        if (inView(node)) reveal(node);
      });
    }, 1500);

    // Stagger the first screenful so cards cascade instead of popping together.
    nodes.forEach(adopt);

    /* Content that streams in after the query resolves (or after the loading
       skeleton is replaced) is picked up too — a view can mount before its
       data arrives, so this is the path most detail pages take. */
    const mo = new MutationObserver((records) => {
      for (const record of records) {
        record.addedNodes.forEach((added) => {
          if (!(added instanceof HTMLElement)) return;
          const found = [
            ...(added.matches("[data-reveal]") ? [added] : []),
            ...Array.from(added.querySelectorAll<HTMLElement>("[data-reveal]")),
          ];
          found.forEach(adopt);
        });
      }
    });
    mo.observe(scope, { childList: true, subtree: true });

    return () => {
      window.clearInterval(failsafe);
      io.disconnect();
      mo.disconnect();
    };
  }, [key]);
}
