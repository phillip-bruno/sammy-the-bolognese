"use client";

/**
 * Custom beveled 7-segment display modeled after the Evangelion
 * Active Time Remaining (活動限界まで) countdown numerals.
 */

const DIGIT_MAP: Record<string, number> = {
  "0": 0b0111111,
  "1": 0b0000110,
  "2": 0b1011011,
  "3": 0b1001111,
  "4": 0b1100110,
  "5": 0b1101101,
  "6": 0b1111101,
  "7": 0b0000111,
  "8": 0b1111111,
  "9": 0b1101111,
  "-": 0b1000000,
  " ": 0b0000000,
};

const SEG_POLYS: string[] = [
  "8,2 48,2 40,14 16,14",
  "51,5 54,10 54,46 47,49 41,42 42,16",
  "47,51 54,54 54,90 51,95 42,84 41,58",
  "16,86 40,86 48,98 8,98",
  "9,51 15,58 14,84 5,95 2,90 2,54",
  "5,5 14,16 15,42 9,49 2,46 2,10",
  "11,50 18,43 38,43 45,50 38,57 18,57",
];

function SevenSegChar({
  ch,
  x,
  scale = 1,
  yOff = 0,
}: {
  ch: string;
  x: number;
  scale?: number;
  yOff?: number;
}) {
  if (ch === ":") {
    return (
      <g transform={`translate(${x}, ${yOff}) scale(${scale})`}>
        <circle cx={9} cy={31} r={5.2} className="eu-7seg-on" />
        <circle cx={9} cy={69} r={5.2} className="eu-7seg-on" />
      </g>
    );
  }
  if (ch === ".") {
    return (
      <g transform={`translate(${x}, ${yOff}) scale(${scale})`}>
        <circle cx={8} cy={91} r={5.4} className="eu-7seg-on" />
      </g>
    );
  }
  const mask = DIGIT_MAP[ch] ?? 0;
  return (
    <g transform={`translate(${x}, ${yOff}) scale(${scale})`}>
      {SEG_POLYS.map((pts, i) => (
        <polygon
          key={i}
          points={pts}
          className={(mask & (1 << i)) !== 0 ? "eu-7seg-on" : "eu-7seg-off"}
        />
      ))}
    </g>
  );
}

export function EvaCountdownDigits({
  mins,
  secs,
  centis,
  className,
}: {
  mins: string;
  secs: string;
  centis: string;
  className?: string;
}) {
  const items = [
    { ch: mins[0] ?? "0", x: 6, scale: 1, yOff: 0 },
    { ch: ":", x: 66, scale: 1, yOff: 0 },
    { ch: secs[0] ?? "0", x: 86, scale: 1, yOff: 0 },
    { ch: secs[1] ?? "0", x: 150, scale: 1, yOff: 0 },
    { ch: ":", x: 212, scale: 0.78, yOff: 22 },
    { ch: centis[0] ?? "0", x: 230, scale: 0.78, yOff: 22 },
    { ch: centis[1] ?? "0", x: 280, scale: 0.78, yOff: 22 },
  ];
  return (
    <svg
      viewBox="0 0 338 104"
      className={className}
      data-bloom
      aria-label={`${mins}:${secs}.${centis}`}
      role="img"
      preserveAspectRatio="xMidYMid meet"
    >
      <g transform="translate(8, 2) skewX(-5)">
        {items.map((it, idx) => (
          <SevenSegChar key={idx} {...it} />
        ))}
      </g>
    </svg>
  );
}
