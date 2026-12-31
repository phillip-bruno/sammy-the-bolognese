"use client";

import { useId, type CSSProperties } from "react";
import "./styles/evangelion-emergency.css";

/**
 * EvaEmergencyHex: one emergency tile. A flat-top regular hexagon (level top
 * and bottom edges, points at left and right), with a large ▲ centred in the
 * upper part, the word running level across the middle between the side
 * points, and a large ▼ centred in the lower part. Nothing inside is rotated.
 *
 * Plain SVG in a fixed viewBox, so it scales to any size and the theme's CSS
 * recolours it (app/ui/evangelion/evangelion-emergency.css): solid red with
 * black ink in Original, a hairline outline in Modern and Mono. EvaEmergency
 * builds its wall from these tiles.
 *
 * Grain: one small fractal-noise texture (a data URI, so the browser decodes
 * it once for every tile) is laid over the plate and the ink in hard-light
 * blend, like printed or cel grain. It is grey noise, so Mono stays grey.
 */

export interface EvaEmergencyHexProps {
  /** The word across the middle; also the tile's accessible name. */
  word?: string;
  /** Rendered width in px; the height follows (sqrt(3)/2 of the width). */
  size?: number;
  /** red (the default), amber or a muted grey */
  tone?: "red" | "amber" | "grey";
  /** Modern and Mono fill a lit tile solid instead of drawing it in outline. */
  lit?: boolean;
  /** Play the strike once on mount: the tile flashes hot and settles. */
  ignite?: boolean;
  /** Film grain over the plate and ink: true, false, or an amount from 0 to 1. */
  grain?: boolean | number;
  /** Decorative tiles (a wall of them) are hidden from assistive technology. */
  decorative?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** viewBox: a regular flat-top hexagon 200 wide, sqrt(3) * 100 tall */
export const HEX_W = 200;
export const HEX_H = 100 * Math.sqrt(3);

/** 160 px of grey fractal noise, tiled. Shared by every tile. */
const GRAIN_URL =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n" x="0" y="0"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 0 1"/><feComponentTransfer><feFuncR type="linear" slope="2.4" intercept="-0.7"/><feFuncG type="linear" slope="2.4" intercept="-0.7"/><feFuncB type="linear" slope="2.4" intercept="-0.7"/></feComponentTransfer></filter><rect width="160" height="160" filter="url(#n)"/></svg>`,
  );

const r1 = (n: number) => Math.round(n * 10) / 10;
const HEX = [
  [50, 0],
  [150, 0],
  [200, HEX_H / 2],
  [150, HEX_H],
  [50, HEX_H],
  [0, HEX_H / 2],
]
  .map(([x, y]) => `${r1(x)},${r1(y)}`)
  .join(" ");
// ▲ from 10% to 38% of the height, ▼ from 62% to 90%, both 30% of the width
const UP = `100,${r1(HEX_H * 0.1)} 130,${r1(HEX_H * 0.38)} 70,${r1(HEX_H * 0.38)}`;
const DOWN = `70,${r1(HEX_H * 0.62)} 130,${r1(HEX_H * 0.62)} 100,${r1(HEX_H * 0.9)}`;

export function EvaEmergencyHex({
  word = "EMERGENCY",
  size = 200,
  tone = "red",
  lit = false,
  ignite = false,
  grain = true,
  decorative = false,
  className,
  style,
}: EvaEmergencyHexProps) {
  const id = `${useId().replace(/:/g, "")}-grain`;
  const amount = grain === true ? 0.26 : grain === false ? 0 : Math.max(0, Math.min(1, grain));
  return (
    <svg
      className={["eu-hex", className].filter(Boolean).join(" ")}
      data-tone={tone}
      data-lit={lit ? "" : undefined}
      data-ignite={ignite ? "" : undefined}
      data-bloom="text"
      width={size}
      height={r1((size * HEX_H) / HEX_W)}
      viewBox={`0 0 ${HEX_W} ${r1(HEX_H)}`}
      style={style}
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": word })}
    >
      {amount > 0 && (
        <defs>
          <pattern id={id} patternUnits="userSpaceOnUse" width={90} height={90}>
            <image href={GRAIN_URL} width={90} height={90} preserveAspectRatio="none" />
          </pattern>
        </defs>
      )}
      <polygon className="eu-hex-plate" points={HEX} />
      <polygon className="eu-hex-mark" points={UP} />
      <polygon className="eu-hex-mark" points={DOWN} />
      <text
        className="eu-hex-word"
        x={100}
        y={HEX_H / 2}
        textAnchor="middle"
        dominantBaseline="central"
        textLength={164}
        lengthAdjust="spacingAndGlyphs"
      >
        {word}
      </text>
      {amount > 0 && (
        <polygon
          className="eu-hex-grain"
          points={HEX}
          fill={`url(#${id})`}
          style={{ "--hex-grain": amount } as CSSProperties}
        />
      )}
    </svg>
  );
}
