import { useMemo } from 'react';
import type { Size } from '../hooks/useStageSize';
import { justify } from '../lib/layout';
import type { MediaItem } from '../lib/media';
import { Tile } from './Tile';

interface Props {
  batch: MediaItem[];
  size: Size;
  fileNumber: (item: MediaItem) => string;
  onOpen: (index: number) => void;
}

export function Stage({ batch, size, fileNumber, onOpen }: Props) {
  const rows = useMemo(() => justify(batch, size.w, size.h), [batch, size]);
  let index = 0;

  return (
    <div className="collage" role="group" aria-label="Photos of Sammy">
      {rows.map(row => (
        <div className="row" key={row.items[0].file} style={{ width: row.width, height: row.height }}>
          {row.items.map(item => {
            const i = index++;
            return (
              <Tile
                key={item.file}
                item={item}
                index={i}
                height={row.height}
                number={fileNumber(item)}
                onOpen={() => onOpen(i)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}
