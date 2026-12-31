import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { SlideshowClock } from './clock';
import { Deck } from './deck';
import { GAP, justify, partition, tileCount } from './layout';
import { logDate, normalise, syncRank, url, type MediaItem } from './media';

// Use the real manifest, so the tests see the real names and shapes.
const media: MediaItem[] = JSON.parse(readFileSync('images.json', 'utf8')).media.map(normalise);

function memoryStore(initial?: string) {
  const data = new Map<string, string>(initial ? [['sammy_seen_v1', initial]] : []);
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

describe('deck', () => {
  it('shows each item one time before a repeat', () => {
    const deck = new Deck(media, memoryStore());
    const shown: string[] = [];
    while (shown.length + 6 <= media.length) {
      const batch = deck.pick(6);
      deck.markShown(batch);
      shown.push(...batch.map(m => m.file));
    }
    expect(new Set(shown).size).toBe(shown.length);
    expect(deck.seenCount).toBe(shown.length);
  });

  it('does not show a photo again immediately when a new pass starts', () => {
    const deck = new Deck(media, memoryStore());
    let previous: string[] = [];
    for (let i = 0; i < 200; i++) {
      const batch = deck.pick(6);
      const files = batch.map(m => m.file);
      expect(new Set(files).size).toBe(6);
      expect(files.filter(f => previous.includes(f))).toEqual([]);
      deck.markShown(batch);
      previous = files;
    }
  });

  it('continues after a reload and ignores deleted files', () => {
    const store = memoryStore(JSON.stringify([media[0].file, 'images/deleted.jpg']));
    const deck = new Deck(media, store);
    expect(deck.seenCount).toBe(1);
    expect(deck.pick(media.length - 1).map(m => m.file)).not.toContain(media[0].file);
  });

  it('starts a new pass when storage is damaged', () => {
    expect(new Deck(media, memoryStore('{not json')).seenCount).toBe(0);
  });

  it('puts returned items back on the top', () => {
    const deck = new Deck(media, memoryStore());
    const batch = deck.pick(4);
    deck.returnToDeck(batch);
    expect(deck.pick(4)).toEqual(batch);
  });

  it('deals a small collection without an endless loop', () => {
    expect(new Deck(media.slice(0, 1), memoryStore()).pick(8)).toHaveLength(1);
    expect(new Deck([], memoryStore()).pick(8)).toEqual([]);
  });
});

describe('layout', () => {
  const stages = [[378, 720], [820, 1060], [1428, 780], [2548, 1320], [700, 260]];

  it.each(stages)('fits %i x %i and keeps each aspect ratio', (W, H) => {
    for (let start = 0; start + 8 <= media.length; start += 8) {
      const items = media.slice(start, start + tileCount(W, H));
      const rows = justify(items, W, H);
      expect(rows.flatMap(r => r.items)).toEqual(items);
      const height = rows.reduce((s, r) => s + r.height, 0) + GAP * (rows.length - 1);
      expect(height).toBeLessThanOrEqual(H + 0.01);
      for (const row of rows) {
        expect(row.width).toBeLessThanOrEqual(W + 0.01);
        const tiles = row.width - GAP * (row.items.length - 1);
        expect(tiles / row.height).toBeCloseTo(row.items.reduce((s, i) => s + i.ar, 0), 5);
      }
    }
  });
});

describe('partition', () => {
  it('always makes the number of rows that we ask for', () => {
    for (let start = 0; start + 8 <= media.length; start++) {
      for (const n of [2, 4, 6, 8]) {
        const items = media.slice(start, start + n);
        for (let rows = 1; rows <= Math.min(4, n); rows++) {
          const groups = partition(items, rows);
          expect(groups).toHaveLength(rows);
          expect(groups.flat()).toEqual(items);
        }
      }
    }
  });

  it('puts two portrait photos in two rows on a phone, in each order', () => {
    const [narrow, wide] = [{ ...media[0], ar: 0.56 }, { ...media[1], ar: 0.75 }];
    expect(justify([narrow, wide], 378, 734)).toHaveLength(2);
    expect(justify([wide, narrow], 378, 734)).toHaveLength(2);
  });
});

describe('clock', () => {
  function run(steps: number[]) {
    vi.stubGlobal('performance', { now: () => 0 });
    vi.stubGlobal('requestAnimationFrame', () => 1);
    const clock = new SlideshowClock(10_000);
    let laps = 0;
    clock.onLap = () => laps++;
    clock.start();
    steps.forEach(t => clock.step(t));
    vi.unstubAllGlobals();
    return { clock, laps };
  }

  it('changes the photos one time in each interval', () => {
    const { laps } = run(Array.from({ length: 251 }, (_, i) => (i + 1) * 100)); // 25.1 s
    expect(laps).toBe(2);
  });

  it('does not change the photos immediately after a hidden tab comes back', () => {
    const { clock, laps } = run([100, 60_000]);
    expect(laps).toBe(0);
    expect(clock.remaining).toBe(10_000 - 100 - 250);
  });
});

describe('filenames', () => {
  it.each([
    ['images/2024-07-05 19.39.57.jpg', '2024.07.05'],
    ['images/PXL_20250413_224245362.mp4', '2025.04.13'],
    ['images/IMG-20240102-WA0001.jpg', '2024.01.02'],
    ['images/signal-2026-12-29-13-31-09-797.jpg', '2026.12.29'],
    ['images/IMG_0011.webp', null],
    ['images/07062026-3s6jin.png', null], // day or month first is not clear
    ['images/2024-13-45.jpg', null],
  ])('reads the log date of %s', (file, date) => {
    expect(logDate(file)).toBe(date);
  });

  it('finds a possible date or no date for each real file', () => {
    for (const { file } of media) {
      const date = logDate(file);
      if (date) expect(date).toMatch(/^20[12]\d\.(0\d|1[0-2])\.([0-2]\d|3[01])$/);
      // A name that starts with a full date must never lose it.
      if (/^images\/20\d\d-\d\d-\d\d/.test(file)) expect(date).not.toBeNull();
    }
  });

  it('reads the sync rank', () => {
    expect(syncRank('images/s_rank_crop.jpg')).toMatchObject({ rank: 'S', ratio: '400%' });
    expect(syncRank('images/e_rank_cropped.jpeg')).toMatchObject({ rank: 'E' });
    expect(syncRank('images/f_rank.jpg')).toBeNull();
    expect(syncRank('images/IMG_0011.webp')).toBeNull();
  });

  it('encodes spaces but keeps the path', () => {
    expect(url('images/a b#1.jpg')).toBe('images/a%20b%231.jpg');
  });
});
