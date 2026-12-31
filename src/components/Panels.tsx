import { useEffect, useState } from 'react';
import { EvaHexField } from './evangelion/hex-field';

const LOADING_DELAY_MS = 150;

/** Shows only if the load is slow, to prevent a short flash. */
export function LoadingPanel() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), LOADING_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return (
    <div className="panel">
      <EvaHexField
        interactive={false}
        eyebrow="SYNC START"
        title="Loading photos"
        subtitle="One moment, please"
        ariaLabel="Loading"
      />
    </div>
  );
}

export function EmptyPanel() {
  return (
    <div className="panel">
      <article className="eu-monolith-card">
        <div className="eu-mono-top">SAMMY // 00</div>
        <div className="eu-mono-num" aria-hidden="true">00</div>
        <h2 className="eu-mono-label">NO SIGNAL</h2>
      </article>
      <p>
        There are no photos yet. Put image or video files in the <code>images/</code> folder and commit
        them. They show here after the next build.
      </p>
    </div>
  );
}

export function ErrorPanel({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="panel" role="alert">
      <EvaHexField
        mode="breach"
        interactive={false}
        eyebrow="SIGNAL LOST"
        title="Couldn't load the photos"
        ariaLabel="Signal lost"
      />
      <p>The photo list didn't come back. Sammy is fine. The problem is the network.</p>
      <button type="button" className="eu-btn" data-variant="primary" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
