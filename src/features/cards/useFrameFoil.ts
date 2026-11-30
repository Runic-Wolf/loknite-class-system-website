import { useEffect, useRef } from 'react';

export function useFrameFoil(active: boolean) {
  const svg = useRef<SVGSVGElement>(null);
  const gradient = useRef<SVGRadialGradientElement>(null);

  useEffect(() => {
    const face = svg.current?.parentElement;
    const light = gradient.current;
    if (!active || !face || !light) return;
    const finePointer = window.matchMedia('(prefers-reduced-motion: no-preference) and (any-pointer: fine)');
    let frame = 0;
    let point = [250, 300];
    const paint = () => {
      frame = 0;
      light.setAttribute('cx', String(point[0]));
      light.setAttribute('cy', String(point[1]));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const move = (event: PointerEvent) => {
      if (!finePointer.matches || event.pointerType === 'touch') return;
      const bounds = face.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      point = [(event.clientX - bounds.left) / bounds.width * 500, (event.clientY - bounds.top) / bounds.height * 700];
      schedule();
    };
    const reset = () => { point = [250, 300]; schedule(); };
    face.addEventListener('pointermove', move, { passive: true });
    face.addEventListener('pointerleave', reset);
    finePointer.addEventListener('change', reset);
    return () => {
      cancelAnimationFrame(frame);
      point = [250, 300];
      paint();
      face.removeEventListener('pointermove', move);
      face.removeEventListener('pointerleave', reset);
      finePointer.removeEventListener('change', reset);
    };
  }, [active]);

  return { svg, gradient };
}
