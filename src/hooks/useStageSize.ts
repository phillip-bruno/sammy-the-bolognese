import { useLayoutEffect, useRef, useState } from 'react';

export interface Size {
  w: number;
  h: number;
}

/** The content size of an element. It updates when the element changes size. */
export function useStageSize() {
  const ref = useRef<HTMLElement>(null);
  const [size, setSize] = useState<Size | null>(null);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      setSize(old => (old && old.w === w && old.h === h ? old : { w, h }));
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return [ref, size] as const;
}
