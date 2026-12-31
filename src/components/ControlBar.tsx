import { useSyncExternalStore } from 'react';
import type { SlideshowClock } from '../lib/clock';
import { EvaCountdownDigits } from './evangelion/seven-seg';
import { Jp } from './Jp';

function Countdown({ clock }: { clock: SlideshowClock }) {
  const centis = useSyncExternalStore(clock.subscribe, () => Math.ceil(clock.remaining / 10));
  const pad = (n: number) => String(n).padStart(2, '0');
  // The digits change too fast for a screen reader.
  return (
    <div className="countdown" aria-hidden="true">
      <div className="countdown-label">
        <Jp>次の写真まで</Jp>
        <span>NEXT ROTATION</span>
      </div>
      <EvaCountdownDigits
        className="countdown-digits"
        mins={String(Math.floor(centis / 6000))}
        secs={pad(Math.floor(centis / 100) % 60)}
        centis={pad(centis % 100)}
      />
    </div>
  );
}

interface Props {
  clock: SlideshowClock;
  playing: boolean;
  onToggle: () => void;
  onShuffle: () => void;
}

export function ControlBar({ clock, playing, onToggle, onShuffle }: Props) {
  return (
    <div className="control-bar" data-playing={playing || undefined}>
      <Countdown clock={clock} />
      <div className="control-buttons">
        <button
          type="button"
          className="eu-btn"
          aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
          onClick={onToggle}
        >
          <svg className="btn-icon" viewBox="0 0 12 12" aria-hidden="true">
            <path d={playing ? 'M2 1h3v10H2zM7 1h3v10H7z' : 'M2 1l9 5-9 5z'} />
          </svg>
          {playing ? 'Pause' : 'Play'}
        </button>
        <button type="button" className="eu-btn" data-variant="primary" onClick={onShuffle}>
          Shuffle
        </button>
      </div>
    </div>
  );
}
