import type { MediaItem } from './media';

/**
 * A shuffled deck: each item shows one time before an item shows again.
 *
 * The seen list is in localStorage, so a reload or a later visit continues
 * through the deck and does not start again.
 */

const SEEN_KEY = 'sammy_seen_v1';
const RECENT_COUNT = 16; // the last items shown do not go to the start of a new pass

type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function shuffled<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Deck {
  private cards: MediaItem[] = [];
  private seen = new Set<string>(); // files shown in this pass, oldest first
  private onScreen = new Set<string>();

  constructor(
    private readonly media: readonly MediaItem[],
    private readonly store: Store | null = safeStorage(),
  ) {
    const files = new Set(media.map(m => m.file));
    try {
      const saved: string[] = JSON.parse(this.store?.getItem(SEEN_KEY) || '[]');
      // Remove deleted files. New files are simply not in the seen list.
      this.seen = new Set(saved.filter(f => files.has(f)));
    } catch {
      this.seen = new Set(); // storage is blocked or damaged: start a new pass
    }
    this.cards = shuffled(media.filter(m => !this.seen.has(m.file)));
  }

  /** How many files this browser has shown in this pass. */
  get seenCount(): number {
    return this.seen.size;
  }

  /**
   * Start a new pass. Recent items go to the bottom of the new deck, and the
   * items on the screen go to the very bottom, so a photo does not come back
   * immediately. `dealing` is the batch in progress: do not deal it again.
   */
  private reshuffle(dealing: MediaItem[]) {
    const held = new Set(dealing.map(m => m.file));
    const recent = new Set([...this.seen].slice(-RECENT_COUNT));
    this.seen.clear();

    const rest = this.media.filter(m => !held.has(m.file));
    const tier = (m: MediaItem) => (this.onScreen.has(m.file) ? 2 : recent.has(m.file) ? 1 : 0);
    this.cards = [0, 1, 2].flatMap(t => shuffled(rest.filter(m => tier(m) === t)));
  }

  /** Deal n items. An item counts as seen only after markShown(). */
  pick(n: number): MediaItem[] {
    const chosen: MediaItem[] = [];
    const want = Math.min(n, this.media.length);
    while (chosen.length < want) {
      if (!this.cards.length) this.reshuffle(chosen);
      chosen.push(this.cards.shift()!);
    }
    return chosen;
  }

  /** Put items that were dealt but not shown back on the top. */
  returnToDeck(items: MediaItem[]) {
    const files = new Set(items.map(m => m.file));
    this.cards = items.concat(this.cards.filter(m => !files.has(m.file)));
  }

  markShown(items: MediaItem[]) {
    this.onScreen = new Set(items.map(m => m.file));
    for (const m of items) {
      this.seen.delete(m.file); // add it again to keep the set in shown order
      this.seen.add(m.file);
    }
    try {
      this.store?.setItem(SEEN_KEY, JSON.stringify([...this.seen]));
    } catch {
      /* private browsing: remember for this visit only */
    }
  }
}

function safeStorage(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}
