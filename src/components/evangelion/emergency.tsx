"use client";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { EvaEmergencyHex, HEX_H, HEX_W } from "./emergency-hex";
import { playSfx } from "./sfx";

/**
 * EvaEmergency: a full-viewport alarm takeover.
 *
 * A flat-top honeycomb of EvaEmergencyHex tiles (a big ▲, the word level
 * across the middle, a big ▼), straight on. It starts nearly blank: a few
 * tiles on black, then the rest flash into place in scattered clusters (each
 * arrives once with an overexposed pop and stays lit), throwing red halation
 * into the dark, until
 * the whole screen is wall and the gutters glow dark red. Then the wall
 * holds, breathes, or blinks (never faster than 3 per second). A small dock at
 * the bottom carries the title, the message and ACKNOWLEDGE.
 *
 * The wall is drawn flat and straight on, so it works as a 2D web component;
 * any camera tilt belongs to whoever films it.
 *
 * Built on the SDK AlertDialog, so the overlay opens in the browser's top
 * layer (above the shell's top bar, sidebar and any dev toolbar), locks
 * scrolling, traps focus, closes on Escape and returns focus on close. The
 * top layer renders in place in the DOM, so the overlay still sits inside
 * `.eu-shell` and inherits the active theme's tokens.
 *
 * The wall is laid out from the viewport size after mount (the overlay is
 * never server rendered), and its ignition order comes from a seeded PRNG,
 * so it is the same alarm every time.
 */

export interface EvaEmergencyProps {
  /** Whether the takeover is showing. */
  open: boolean;
  /** Called when the takeover asks to open or close (Escape, ACKNOWLEDGE). */
  onOpenChange: (open: boolean) => void;
  /** Word printed on every tile, and the dialog's accessible title. */
  label?: string;
  /** Short operator message in the dock; the dialog description. */
  message?: ReactNode;
  /** Incident code in the dock, e.g. "K4-ALM-0712". */
  code?: string;
  /** Allow Escape and show ACKNOWLEDGE. When false, only the parent closes it. */
  dismissible?: boolean;
  /** Called when ACKNOWLEDGE is pressed, before the takeover closes. */
  onAcknowledge?: () => void;
  /** Play the alarm cue on open (only when page sound is on). */
  sound?: boolean;
  /** Seed for the tile ignition jitter. */
  seed?: number;
  /** How the wall fills: scatter (the default) starts nearly blank and
   *  flashes tiles on in scattered clusters; the others sweep from a side or
   *  the centre. */
  from?: "scatter" | "right" | "left" | "center";
  /** How long the wall takes to fill, ms. */
  igniteMs?: number;
  /** What the full wall does: strobe (the default: the whole wall cuts
   *  between lit and dark-with-edges twice a second, with no white anywhere;
   *  its tiles arrive straight to lit), hold still, breathe slowly, or blink
   *  (1.25 per second). The calmer pulses arrive with a white pop per tile. */
  pulse?: "strobe" | "steady" | "breathe" | "blink";
}

/* ---------------------------------------------------------------------------
   Layout: a flat-top honeycomb of EvaEmergencyHex tiles, level and straight
   on. Columns sit one hexagon apart at 30 degrees, so odd columns drop by
   half a row.
   --------------------------------------------------------------------------- */

/** gutter between tiles, as a share of the tile width */
const GAP = 0.05;
/** Default ignition time, ms. */
const IGNITE_MS = 2800;
/** The dock arrives and the wall starts to pulse this long after it is full, ms. */
const SETTLE_MS = 240;
/** Ignition lands on a 40 ms grid, the frame rate of the film it copies. */
const FRAME_MS = 40;

interface Tile {
  key: string;
  x: number;
  y: number;
  delay: number;
  hi: number;
  lit: boolean;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tile width for a viewport: about ten columns and six rows on 1600x900. */
function tileSize(vw: number) {
  return Math.max(96, Math.min(vw / 8.2, 210));
}

function layoutWall(
  vw: number,
  vh: number,
  seed: number,
  from: NonNullable<EvaEmergencyProps["from"]>,
  ignite: number,
): { size: number; tiles: Tile[] } {
  const S = tileSize(vw);
  const H = (S * HEX_H) / HEX_W;
  const pitchY = H + S * GAP;
  const pitchX = (pitchY * Math.sqrt(3)) / 2;
  const cols = Math.ceil(vw / pitchX / 2) + 1;
  const rows = Math.ceil(vh / pitchY / 2) + 1;
  const rand = mulberry32(seed);
  const tiles: Tile[] = [];

  for (let c = -cols; c <= cols; c++) {
    const drop = ((c % 2) + 2) % 2 ? pitchY / 2 : 0;
    for (let r = -rows; r <= rows; r++) {
      const cx = vw / 2 + c * pitchX;
      const cy = vh / 2 + r * pitchY + drop;
      const x = cx - S / 2;
      const y = cy - H / 2;
      if (x + S < 0 || y + H < 0 || x > vw || y > vh) continue;
      tiles.push({
        key: `${c}:${r}`,
        x,
        y,
        delay: 0,
        hi: 0.95 + rand() * 0.05,
        lit: rand() < 0.3,
      });
    }
  }

  // Ignition order, with a little seeded jitter. Delays bunch toward the end:
  // a few plates alone on black, then the wall floods. A sweep lights the
  // tiles nearest its origin first. Scatter: a handful of cluster seeds; a tile's turn comes from its
  // distance to the nearest seed, so clusters grow out of a blank screen
  const seeds = Array.from({ length: 7 }, () => [rand(), rand()] as const);
  const score = tiles.map((t) => {
    const nx = (t.x + S / 2) / vw;
    const ny = (t.y + H / 2) / vh;
    if (from === "scatter") {
      const d = Math.min(...seeds.map(([sx, sy]) => Math.hypot(nx - sx, (ny - sy) * (vh / vw))));
      return d * 2.4 + rand() * 0.35;
    }
    const along =
      from === "left" ? nx : from === "center" ? Math.hypot(nx - 0.5, (ny - 0.5) * 0.7) * 1.6 : 1 - nx;
    return along + ny * 0.12 + rand() * 0.22;
  });
  const order = tiles.map((_, i) => i).sort((a, b) => score[a] - score[b]);
  const n = order.length;
  order.forEach((ti, rank) => {
    const t = n > 1 ? rank / (n - 1) : 0;
    tiles[ti].delay = Math.round((ignite * Math.pow(t, 0.62)) / FRAME_MS) * FRAME_MS;
  });

  return { size: S, tiles };
}

function EmergencyWall({
  label,
  seed,
  from,
  pulse,
  ignite,
}: {
  label: string;
  seed: number;
  from: NonNullable<EvaEmergencyProps["from"]>;
  pulse: NonNullable<EvaEmergencyProps["pulse"]>;
  ignite: number;
}) {
  const [view, setView] = useState<{ w: number; h: number } | null>(null);
  const [settled, setSettled] = useState(false);

  useLayoutEffect(() => {
    const read = () => setView({ w: window.innerWidth, h: window.innerHeight });
    read();
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(read);
    };
    window.addEventListener("resize", onResize);
    const t = window.setTimeout(() => setSettled(true), ignite + SETTLE_MS + 400);
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, [ignite]);

  const wall = useMemo(
    () => (view ? layoutWall(view.w, view.h, seed, from, ignite) : null),
    [view, seed, from, ignite],
  );

  return (
    <div
      className="eu-emg-wall"
      data-settled={settled ? "" : undefined}
      data-pulse={pulse}
      aria-hidden
    >
      {wall?.tiles.map((t) => (
        <div
          key={t.key}
          className="eu-emg-tile"
          style={
            {
              left: t.x,
              top: t.y,
              "--emg-d": `${t.delay}ms`,
              "--emg-hi": t.hi.toFixed(2),
            } as CSSProperties
          }
        >
          <EvaEmergencyHex word={label} size={wall.size} lit={t.lit} ignite decorative />
        </div>
      ))}
    </div>
  );
}

export function EvaEmergency({
  open,
  onOpenChange,
  label = "EMERGENCY",
  message,
  code,
  dismissible = true,
  onAcknowledge,
  sound = true,
  seed = 1995,
  from = "scatter",
  pulse = "strobe",
  igniteMs = IGNITE_MS,
}: EvaEmergencyProps) {
  const ignite = Math.max(0, igniteMs);
  useEffect(() => {
    if (open && sound) playSfx("alert");
  }, [open, sound]);

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next, details) => {
        if (!next && !dismissible) {
          details?.cancel?.();
          return;
        }
        onOpenChange(next);
      }}
    >
      <AlertDialogContent
        className="eu-emg"
        data-bloom-cover=""
        initialFocus={dismissible ? "auto" : "content"}
        style={{ "--emg-full": `${ignite + SETTLE_MS}ms` } as CSSProperties}
      >
        <EmergencyWall label={label} seed={seed} from={from} pulse={pulse} ignite={ignite} />
        <div className="eu-emg-crt" aria-hidden />
        <div className="eu-emg-dock">
          <div className="eu-emg-head">
            <span className="eu-emg-jp" data-bloom="text" aria-hidden>
              非常事態
            </span>
            <AlertDialogTitle className="eu-emg-title" data-bloom="text">{label}</AlertDialogTitle>
            {code ? <span className="eu-emg-code">{code}</span> : null}
          </div>
          {message ? (
            <AlertDialogDescription className="eu-emg-msg">{message}</AlertDialogDescription>
          ) : null}
          {dismissible ? (
            <AlertDialogClose
              className="eu-btn eu-emg-ack"
              data-variant="emergency"
              onClick={() => {
                playSfx("confirm");
                onAcknowledge?.();
              }}
            >
              ACKNOWLEDGE
            </AlertDialogClose>
          ) : null}
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export interface EvaEmergencyTriggerProps
  extends Omit<ComponentProps<typeof Button>, "onClick"> {
  /** Everything EvaEmergency takes except open/onOpenChange. */
  emergency?: Partial<Omit<EvaEmergencyProps, "open" | "onOpenChange">>;
}

/**
 * A self-contained trigger: a button that owns the open state and raises the
 * takeover. Drop it anywhere; focus returns to it on close.
 */
export function EvaEmergencyTrigger({ emergency, children, ...props }: EvaEmergencyTriggerProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" {...props} onClick={() => setOpen(true)}>
        {children ?? "RAISE EMERGENCY"}
      </Button>
      <EvaEmergency {...emergency} open={open} onOpenChange={setOpen} />
    </>
  );
}

/**
 * Small helper for raising the takeover from anywhere in a component:
 *
 *   const alarm = useEvaEmergency()
 *   <button onClick={() => alarm.raise({ code: "K4-ALM-0712" })}>…</button>
 *   <EvaEmergency {...alarm.props} />
 */
export function useEvaEmergency(defaults: Partial<Omit<EvaEmergencyProps, "open" | "onOpenChange">> = {}) {
  const [state, setState] = useState<{
    open: boolean;
    extra: Partial<Omit<EvaEmergencyProps, "open" | "onOpenChange">>;
  }>({ open: false, extra: {} });
  const defaultsRef = useRef(defaults);
  useEffect(() => {
    defaultsRef.current = defaults;
  });

  const raise = useCallback(
    (extra: Partial<Omit<EvaEmergencyProps, "open" | "onOpenChange">> = {}) =>
      setState({ open: true, extra }),
    [],
  );
  const clear = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const onOpenChange = useCallback((next: boolean) => setState((s) => ({ ...s, open: next })), []);

  return {
    open: state.open,
    raise,
    clear,
    props: {
      ...defaults,
      ...state.extra,
      open: state.open,
      onOpenChange,
    } satisfies EvaEmergencyProps,
  };
}
