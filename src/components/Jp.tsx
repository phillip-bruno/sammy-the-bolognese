import type { ReactNode } from 'react';

/** Japanese text. It is only decoration, so screen readers ignore it. */
export function Jp({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span lang="ja" aria-hidden="true" className={className}>
      {children}
    </span>
  );
}
