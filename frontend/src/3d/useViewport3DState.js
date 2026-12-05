import { useEffect, useRef, useState } from 'react';

/**
 * Coordinates 3D Canvas lifecycle for performance and accessibility:
 * - Pauses continuous rendering (`frameloop="demand"`) when scrolled out of view.
 * - Defaults to paused when the user enables `prefers-reduced-motion: reduce`.
 */
export default function useViewport3DState() {
  const containerRef = useRef(null);
  const [prefersReduced, setPrefersReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [paused, setPaused] = useState(prefersReduced);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => {
      setPrefersReduced(e.matches);
      if (e.matches) setPaused(true);
    };
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.08 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return {
    containerRef,
    prefersReduced,
    paused,
    inView,
    frameloop: inView && !paused ? 'always' : 'demand',
    togglePaused: () => setPaused((p) => !p)
  };
}
