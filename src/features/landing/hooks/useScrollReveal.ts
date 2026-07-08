import { useEffect, useRef } from "react";

/**
 * Scroll-triggered reveal hook.
 *
 * Adds `opacity-0 translate-y-4` by default to each observed element,
 * then removes those classes (via `data-revealed`) when the element
 * scrolls into the viewport. This keeps the initial paint invisible
 * and only reveals elements once.
 *
 * Usage:
 *   <div ref={register} className="transition-all duration-700" />
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Initially hide
    el.classList.add("opacity-0", "translate-y-4");

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          // Remove hidden classes to trigger CSS transition
          el.classList.remove("opacity-0", "translate-y-4");
          el.setAttribute("data-revealed", "true");
          observer.unobserve(el);
        }
      },
      { threshold: 0.1, rootMargin: "0px 0px -60px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}
