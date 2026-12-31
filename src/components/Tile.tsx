import type { CSSProperties } from 'react';
import { sourceFor, url, type MediaItem } from '../lib/media';

interface Props {
  item: MediaItem;
  index: number;
  height: number;
  number: string;
  onOpen: () => void;
}

export function Tile({ item, index, height, number, onOpen }: Props) {
  const isVideo = item.type === 'video';
  // If the sum of flex-grow in a row is less than 1, the tiles do not fill the
  // row. One portrait photo has a ratio of 0.75, so use a larger scale.
  const flexGrow = item.ar * 100;
  return (
    <button
      type="button"
      className="tile"
      style={{ flexGrow, '--i': index } as CSSProperties}
      aria-label={isVideo ? 'Play video of Sammy' : 'View photo of Sammy larger'}
      onClick={onOpen}
    >
      <img
        src={sourceFor(item, height)}
        alt="" // the button has the label
        decoding="async"
        draggable={false}
        onError={e => {
          // If a thumbnail is missing, use the original one time.
          const img = e.currentTarget;
          if (img.dataset.fallback || isVideo) return;
          img.dataset.fallback = 'true';
          img.src = url(item.file);
        }}
      />
      {isVideo && (
        <svg className="play-mark" viewBox="0 0 100 88" aria-hidden="true">
          <polygon points="26,3 74,3 97,44 74,85 26,85 3,44" />
          <path d="M40 26v36l30-18Z" />
        </svg>
      )}
      <span className="tile-tag" aria-hidden="true">
        {isVideo ? 'VIDEO' : 'FILE'} {number}
      </span>
    </button>
  );
}
