import { useCallback, useEffect, useRef, useState } from 'react';
import { Deck } from '../lib/deck';
import { tileCount } from '../lib/layout';
import { loadMedia, sourceFor, type MediaItem } from '../lib/media';
import type { Size } from './useStageSize';

const RESIZE_DELAY_MS = 180;

export type GalleryStatus = 'loading' | 'ready' | 'empty' | 'error';

/** Loads the media, deals batches from the deck, and preloads the next batch. */
export function useGallery(size: Size | null) {
  const [status, setStatus] = useState<GalleryStatus>('loading');
  const [attempt, setAttempt] = useState(0);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [batch, setBatch] = useState<MediaItem[]>([]);
  const [seen, setSeen] = useState(0);
  const deck = useRef<Deck | null>(null);
  const next = useRef<MediaItem[]>([]);
  const count = size ? tileCount(size.w, size.h) : 0;

  useEffect(() => {
    let current = true;
    setStatus('loading');
    loadMedia().then(
      list => {
        if (!current) return;
        deck.current = new Deck(list);
        next.current = [];
        setMedia(list);
        setBatch([]);
        setStatus(list.length ? 'ready' : 'empty');
      },
      () => current && setStatus('error'),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  const advance = useCallback(() => {
    if (!deck.current || !count || !size) return;
    const shown = next.current.length ? next.current : deck.current.pick(count);
    deck.current.markShown(shown);
    setBatch(shown);
    setSeen(deck.current.seenCount); // read it now: pick() can start a new pass

    // Load the next batch now, so that a shuffle shows immediately.
    next.current = deck.current.pick(count);
    for (const item of next.current) {
      const img = new Image();
      img.decoding = 'async';
      img.src = sourceFor(item, size.h / 2);
    }
  }, [count, size]);

  // Deal the first batch. Deal again when a new window size needs a different
  // number of tiles. If the number is the same, only the layout changes.
  const want = Math.min(count, media.length);
  useEffect(() => {
    if (status !== 'ready' || !want || batch.length === want) return;
    const deal = () => {
      deck.current?.returnToDeck(next.current);
      next.current = [];
      advance();
    };
    if (!batch.length) {
      deal();
      return;
    }
    const timer = setTimeout(deal, RESIZE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [status, want, batch.length, advance]);

  const retry = useCallback(() => setAttempt(n => n + 1), []);

  return { status, media, batch, seen, advance, retry };
}
