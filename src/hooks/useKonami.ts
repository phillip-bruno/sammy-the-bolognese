import { useEffect, useEffectEvent } from 'react';

const CODE = [
  'ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown',
  'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a',
];

/** Calls `onMatch` when the visitor types the Konami code. */
export function useKonami(enabled: boolean, onMatch: () => void) {
  const match = useEffectEvent(onMatch);

  useEffect(() => {
    if (!enabled) return;
    let recent: string[] = [];
    const onKey = (e: KeyboardEvent) => {
      recent = [...recent, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-CODE.length);
      if (recent.join() === CODE.join()) {
        recent = [];
        match();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
