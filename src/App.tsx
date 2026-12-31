import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ConsoleHeader, type SiteTheme } from './components/ConsoleHeader';
import { ControlBar } from './components/ControlBar';
import { EvaShell } from './components/evangelion/shell';
import { EmptyPanel, ErrorPanel, LoadingPanel } from './components/Panels';
import { Stage } from './components/Stage';
import { Viewer } from './components/Viewer';
import { useGallery } from './hooks/useGallery';
import { useKonami } from './hooks/useKonami';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useStageSize } from './hooks/useStageSize';
import { SlideshowClock } from './lib/clock';
import type { MediaItem } from './lib/media';

const INTERVAL_MS = 10_000;
const THEME_KEY = 'sammy_theme_v1';

// Most visitors do not see this, so load it only when it is necessary.
const Emergency = lazy(() =>
  import('./components/evangelion/emergency').then(m => ({ default: m.EvaEmergency })),
);

declare global {
  interface Window {
    goatcounter?: { count: (vars: { path: string; title: string; event: boolean }) => void };
  }
}

function savedTheme(): SiteTheme {
  try {
    return localStorage.getItem(THEME_KEY) === 'mono' ? 'mono' : 'original';
  } catch {
    return 'original';
  }
}

export function App() {
  const [theme, setTheme] = useState(savedTheme);
  const [stageRef, size] = useStageSize();
  const { status, media, batch, seen, advance, retry } = useGallery(size);
  const [viewed, setViewed] = useState<number | null>(null);
  const [emergency, setEmergency] = useState<'never' | 'open' | 'closed'>('never');

  // Visitors who ask for less motion start with a paused slideshow.
  const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [playing, setPlaying] = useState(!reduceMotion);
  useEffect(() => {
    if (reduceMotion) setPlaying(false);
  }, [reduceMotion]);

  const [clock] = useState(() => new SlideshowClock(INTERVAL_MS));
  const running = playing && status === 'ready' && viewed === null && emergency !== 'open';
  useEffect(() => {
    clock.onLap = advance;
  }, [clock, advance]);
  useEffect(() => {
    if (!running) return;
    clock.reset();
    clock.start();
    return () => clock.stop();
  }, [clock, running]);

  useKonami(viewed === null && emergency !== 'open', () => setEmergency('open'));

  const changeTheme = (next: SiteTheme) => {
    setTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private browsing: remember for this visit only */
    }
  };

  const shuffle = () => {
    window.goatcounter?.count({ path: 'shuffle-click', title: 'Shuffle clicked', event: true });
    advance();
    clock.reset();
  };

  const numbers = useMemo(
    () => new Map(media.map((m, i) => [m.file, String(i + 1).padStart(3, '0')])),
    [media],
  );
  const fileNumber = useCallback((item: MediaItem) => numbers.get(item.file) ?? '000', [numbers]);

  return (
    <EvaShell theme={theme} className="console">
      <ConsoleHeader
        total={media.length}
        seen={seen}
        playing={playing}
        theme={theme}
        onThemeChange={changeTheme}
      />

      <main ref={stageRef} className="stage">
        {status === 'loading' && <LoadingPanel />}
        {status === 'empty' && <EmptyPanel />}
        {status === 'error' && <ErrorPanel onRetry={retry} />}
        {status === 'ready' && size && batch.length > 0 && (
          <Stage batch={batch} size={size} fileNumber={fileNumber} onOpen={setViewed} />
        )}
      </main>

      {status === 'ready' && (
        <ControlBar
          clock={clock}
          playing={playing}
          onToggle={() => setPlaying(p => !p)}
          onShuffle={shuffle}
        />
      )}

      <Viewer batch={batch} index={viewed} fileNumber={fileNumber} onIndexChange={setViewed} />

      {emergency !== 'never' && (
        <Suspense>
          <Emergency
            open={emergency === 'open'}
            onOpenChange={open => setEmergency(open ? 'open' : 'closed')}
            label="BOLOGNESE"
            code="PATTERN: WHITE"
            message="An extremely fluffy target is near. Resistance is not possible. Give it a treat."
            pulse="breathe" // the default flashes the full screen in red
            sound={false}
          />
        </Suspense>
      )}
    </EvaShell>
  );
}
