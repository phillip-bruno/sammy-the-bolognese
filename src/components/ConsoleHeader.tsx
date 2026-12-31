import { SegmentedControl, SegmentedControlItem } from '@ui-sdk/react/segmented-control';
import { EvaProgress } from './evangelion/progress';
import { EvaStatTile } from './evangelion/sync/stat-tile';
import { EvaStatusPlate } from './evangelion/sync/status-plate';
import { Jp } from './Jp';

export type SiteTheme = 'original' | 'mono';

interface Props {
  total: number;
  seen: number;
  playing: boolean;
  theme: SiteTheme;
  onThemeChange: (theme: SiteTheme) => void;
}

/** Our own mark: a paw in a hexagon. */
function PawMark() {
  return (
    <svg className="paw-mark" viewBox="0 0 100 88" aria-hidden="true">
      <polygon points="26,3 74,3 97,44 74,85 26,85 3,44" />
      <path d="M50 42c-10 0-19 10-19 19 0 7 6 9 11 7 5-2 11-2 16 0 5 2 11 0 11-7 0-9-9-19-19-19Z" />
      <ellipse cx="28" cy="43" rx="6" ry="8" transform="rotate(-24 28 43)" />
      <ellipse cx="42" cy="28" rx="6.5" ry="9" transform="rotate(-8 42 28)" />
      <ellipse cx="58" cy="28" rx="6.5" ry="9" transform="rotate(8 58 28)" />
      <ellipse cx="72" cy="43" rx="6" ry="8" transform="rotate(24 72 43)" />
    </svg>
  );
}

export function ConsoleHeader({ total, seen, playing, theme, onThemeChange }: Props) {
  return (
    <header className="console-header">
      <div className="console-title">
        <PawMark />
        <div>
          <h1>
            Sammy <span className="title-rest">the Bolognese</span>
          </h1>
          <p>A fluffy little cloud with a waggy tail</p>
        </div>
        <Jp className="console-title-jp">ボロネーゼ</Jp>
      </div>

      {total > 0 && (
        <div className="console-stats">
          <EvaStatTile className="stat-units" label="PHOTOS" labelJp={<Jp>総数</Jp>} value={total} />
          <div className="stat-seen">
            <EvaStatTile label="SEEN" labelJp={<Jp>観測</Jp>} value={seen} unit={`/${total}`} />
            <EvaProgress value={seen} max={total} size="sm" aria-label="Photos seen in this pass" />
          </div>
          <EvaStatusPlate
            live={false}
            tone={playing ? 'ok' : 'warn'}
            label={playing ? 'ROTATING' : 'ON HOLD'}
            labelJp={<Jp>{playing ? '正常' : '待機'}</Jp>}
          />
        </div>
      )}

      <SegmentedControl<SiteTheme>
        aria-label="Theme"
        className="eu-seg eu-theme-seg"
        value={theme}
        onValueChange={value => value && onThemeChange(value)}
      >
        <SegmentedControlItem className="eu-seg-item" value="original">
          Original
        </SegmentedControlItem>
        <SegmentedControlItem className="eu-seg-item" value="mono">
          Mono
        </SegmentedControlItem>
      </SegmentedControl>
    </header>
  );
}
