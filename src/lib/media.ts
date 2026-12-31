/**
 * Gallery media: load the list, build URLs, and read facts from filenames.
 *
 * The list is images.json. The build workflow writes it again each time a file
 * goes into images/. If the list is missing (for example, before the first
 * workflow run), we use the GitHub Contents API. That API permits only
 * 60 requests each hour for each IP address, so it is only a fallback.
 */

export interface MediaItem {
  file: string;
  type: 'image' | 'video';
  w?: number;
  h?: number;
  small?: string;
  large?: string;
  src?: string;
  poster?: string;
  /** width / height */
  ar: number;
}

type MediaEntry = Omit<MediaItem, 'ar'>;

const MANIFEST_URL = 'images.json';
const REPO = 'phillip-bruno/sammy-the-bolognese';
const IMAGES_DIR = 'images';
const CACHE_KEY = 'sammy_media_cache_v2';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const IMAGE_EXTS = /\.(jpe?g|png|gif|webp|avif)$/i;
const VIDEO_EXTS = /\.(mp4|webm|mov)$/i;
const FALLBACK_AR = 0.75; // approximately 95% of the photos are portrait

export function normalise(entry: MediaEntry): MediaItem {
  return { ...entry, ar: entry.w && entry.h ? entry.w / entry.h : FALLBACK_AR };
}

async function loadFromManifest(): Promise<MediaItem[]> {
  const res = await fetch(MANIFEST_URL, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`manifest ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.media)) throw new Error('malformed manifest');
  return data.media.map(normalise);
}

async function loadFromApi(): Promise<MediaItem[]> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.media.map(normalise);
    }
  } catch {
    /* the cache is damaged or blocked: get the list again */
  }

  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${IMAGES_DIR}`);
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const files: { type: string; name: string }[] = await res.json();
  const media: MediaEntry[] = files
    .filter(f => f.type === 'file' && (IMAGE_EXTS.test(f.name) || VIDEO_EXTS.test(f.name)))
    .map(f => ({
      file: `${IMAGES_DIR}/${f.name}`,
      type: VIDEO_EXTS.test(f.name) ? 'video' : 'image',
    }));

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), media }));
  } catch {
    /* private browsing: continue without the cache */
  }
  return media.map(normalise);
}

export async function loadMedia(): Promise<MediaItem[]> {
  try {
    return await loadFromManifest();
  } catch {
    return await loadFromApi();
  }
}

/** Most source filenames contain spaces, so encode each part of the path. */
export function url(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

/** The image to show in a tile of this height. */
export function sourceFor(item: MediaItem, tileHeight: number): string {
  if (item.type === 'video') return url(item.poster || item.file);
  if (!item.small || !item.large) return url(item.file); // API fallback
  const needed = tileHeight * (window.devicePixelRatio || 1);
  return url(needed > 700 ? item.large : item.small);
}

const basename = (file: string) => file.slice(file.lastIndexOf('/') + 1);

/**
 * The date in the filename as YYYY.MM.DD, or null.
 *
 * This is not always the capture date: Signal and WhatsApp use the save date.
 * We do not return the time, because Pixel phones write it in UTC.
 */
export function logDate(file: string): string | null {
  const m = /(?<!\d)(20\d\d)[-_]?(\d\d)[-_]?(\d\d)(?!\d)/.exec(basename(file));
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return `${m[1]}.${m[2]}.${m[3]}`;
}

export interface SyncRank {
  rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'E';
  ratio: string;
  tone: 'ok' | 'warn' | 'neutral';
}

const RANKS: Record<SyncRank['rank'], Omit<SyncRank, 'rank'>> = {
  S: { ratio: '400%', tone: 'ok' },
  A: { ratio: '99.9%', tone: 'ok' },
  B: { ratio: '78.3%', tone: 'ok' },
  C: { ratio: '54.1%', tone: 'warn' },
  D: { ratio: '41.3%', tone: 'warn' },
  E: { ratio: '0.0%', tone: 'neutral' },
};

/** Photos with a name such as s_rank_crop.jpg have an official sync rank. */
export function syncRank(file: string): SyncRank | null {
  const m = /^([sabcde])_rank/i.exec(basename(file));
  if (!m) return null;
  const rank = m[1].toUpperCase() as SyncRank['rank'];
  return { rank, ...RANKS[rank] };
}
