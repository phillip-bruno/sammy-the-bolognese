import type { MediaItem } from './media';

/**
 * Justified rows. All tiles in a row have the same height, and the width of
 * each tile is in proportion to its aspect ratio. Thus each photo keeps its
 * true shape and nothing is cropped. The rows are scaled as a group to fit
 * the height of the stage.
 */

export const GAP = 6;

export interface Row {
  items: MediaItem[];
  width: number;
  height: number;
}

export function tileCount(w: number, h: number): number {
  if (w < 560) return 2;
  if (w < 900 || w * h < 900000) return 4;
  if (w < 1600) return 6;
  return 8;
}

export function partition(items: MediaItem[], rows: number): MediaItem[][] {
  if (rows === 1) return [items];
  const target = items.reduce((s, i) => s + i.ar, 0) / rows;
  const out: MediaItem[][] = [];
  let current: MediaItem[] = [];
  let acc = 0;

  items.forEach((item, idx) => {
    current.push(item);
    acc += item.ar;
    const rowsLeft = rows - out.length - 1;
    const itemsLeft = items.length - idx - 1;
    // Also stop the row when each row that remains needs one of the items that
    // remain. If not, two photos with the narrow one first never make two rows.
    if (rowsLeft > 0 && (itemsLeft === rowsLeft || (acc >= target && itemsLeft > rowsLeft))) {
      out.push(current);
      current = [];
      acc = 0;
    }
  });
  if (current.length) out.push(current);
  return out;
}

export function justify(items: MediaItem[], W: number, H: number): Row[] {
  let best: { groups: MediaItem[][]; heights: number[]; natural: number; score: number } | null = null;

  for (let rows = 1; rows <= Math.min(4, items.length); rows++) {
    const groups = partition(items, rows);
    if (groups.length !== rows) continue;

    const heights = groups.map(
      row => (W - GAP * (row.length - 1)) / row.reduce((s, i) => s + i.ar, 0),
    );
    const natural = heights.reduce((a, b) => a + b, 0) + GAP * (rows - 1);
    // Use the row count whose natural height is nearest to the stage height.
    const score = Math.abs(Math.log(natural / H));
    if (!best || score < best.score) best = { groups, heights, natural, score };
  }
  if (!best) return [];

  const { groups, heights, natural } = best;
  const gaps = GAP * (groups.length - 1);
  const scale = Math.min(1, (H - gaps) / (natural - gaps));

  return groups.map((row, i) => {
    const rowGaps = GAP * (row.length - 1);
    return { items: row, height: heights[i] * scale, width: (W - rowGaps) * scale + rowGaps };
  });
}
