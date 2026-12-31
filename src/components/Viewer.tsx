import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from '@ui-sdk/react/dialog';
import { useEffect, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { logDate, syncRank, url, type MediaItem } from '../lib/media';
import { EvaStatusPlate } from './evangelion/sync/status-plate';
import { Jp } from './Jp';

interface Props {
  batch: MediaItem[];
  index: number | null;
  fileNumber: (item: MediaItem) => string;
  onIndexChange: (index: number | null) => void;
}

/** Shows the thumbnail first, then the original when it is loaded. */
function Photo({ item }: { item: MediaItem }) {
  const [src, setSrc] = useState(url(item.large || item.file));
  useEffect(() => {
    if (!item.large) return;
    const full = new Image();
    full.onload = () => setSrc(full.src);
    full.src = url(item.file);
    return () => {
      full.onload = null;
    };
  }, [item]);
  return <img src={src} alt="Sammy" onError={() => setSrc(url(item.file))} />;
}

function Video({ item }: { item: MediaItem }) {
  // `src` is the H.264 copy from the build. Many browsers cannot play the
  // original, which is usually HEVC.
  return (
    <video
      src={url(item.src || item.file)}
      poster={item.poster && url(item.poster)}
      aria-label="Video of Sammy"
      controls
      autoPlay
      loop
      playsInline
    />
  );
}

export function Viewer({ batch, index, fileNumber, onIndexChange }: Props) {
  const item = index === null ? undefined : batch[index];
  const open = item !== undefined;

  const step = (delta: number) => {
    if (index !== null) onIndexChange((index + delta + batch.length) % batch.length);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    // In a video, the arrow keys move through the video.
    if (e.target instanceof HTMLVideoElement) return;
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  };

  const date = item && logDate(item.file);
  const rank = item && syncRank(item.file);

  return (
    <Dialog open={open} onOpenChange={next => !next && onIndexChange(null)}>
      <DialogBackdrop className="eu-dialog-backdrop" />
      <DialogContent className="eu-dialog viewer" onKeyDown={onKeyDown}>
        {item && (
          <>
            <div className="viewer-head">
              <DialogTitle className="eu-dialog-title">
                {item.type === 'video' ? 'Video' : 'File'} {fileNumber(item)}
              </DialogTitle>
              {date && <span className="eu-badge">Log date {date}</span>}
              {rank && (
                <EvaStatusPlate
                  live={false}
                  tone={rank.tone}
                  label={`SYNC RANK ${rank.rank} · ${rank.ratio}`}
                  labelJp={<Jp>同期率</Jp>}
                />
              )}
              <DialogClose className="eu-btn viewer-close" aria-label="Close viewer">
                Close
              </DialogClose>
            </div>

            <div className="viewer-media" style={{ '--ar': item.ar } as CSSProperties}>
              {item.type === 'video' ? (
                <Video key={item.file} item={item} />
              ) : (
                <Photo key={item.file} item={item} />
              )}
            </div>

            <div className="viewer-foot">
              {batch.length > 1 && (
                <button type="button" className="eu-btn" aria-label="Previous photo" onClick={() => step(-1)}>
                  ◀ Prev
                </button>
              )}
              <span className="viewer-count" aria-live="polite">
                {index! + 1} of {batch.length}
              </span>
              {batch.length > 1 && (
                <button type="button" className="eu-btn" aria-label="Next photo" onClick={() => step(1)}>
                  Next ▶
                </button>
              )}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
