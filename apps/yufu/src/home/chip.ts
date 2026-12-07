import { Effect, Hash, Random } from "effect";

const WIDTH = 1568;
const HEIGHT = 985;
const DIE = { x: 58, y: 54, width: 1452, height: 877 };

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

export interface ChipSeed {
  readonly time: string;
  readonly timezone: string;
  readonly userAgent: string;
  readonly day: string;
}

type BlockKind = "sram" | "logic" | "core" | "phy" | "pll" | "io" | "noc";

const TRACE_COLORS = ["#999999", "#e6e6e6", "#808080", "#bfbfbf"] as const;
const ACCENTS = ["#e6e6e6", "#b3b3b3", "#f2f2f2"] as const;
const PAD_COLORS = ["#bfbfbf", "#ffffff", "#e6e6e6"] as const;

const KINDS: ReadonlyArray<ReadonlyArray<BlockKind>> = [
  ["sram", "sram", "logic"],
  ["core", "core", "logic"],
  ["sram", "logic", "sram"],
  ["logic", "noc", "sram"],
  ["phy", "pll", "io"],
];

const int = (min: number, max: number) => Random.nextIntBetween(Math.ceil(min), Math.floor(max));

const choose = <A>(items: ReadonlyArray<A>): Effect.Effect<A> =>
  Effect.map(int(0, items.length - 1), (index) => items[index]!);

const round = (value: number) => Math.round(value * 10) / 10;

const shrink = (rect: Rect, inset: number): Rect => ({
  x: rect.x + inset,
  y: rect.y + inset,
  width: rect.width - inset * 2,
  height: rect.height - inset * 2,
});

const split = (weights: ReadonlyArray<number>, total: number, gap: number) => {
  const sum = weights.reduce((value, weight) => value + weight, 0);
  const usable = total - gap * (weights.length - 1);
  const prefixes = weights.map((_, index) =>
    weights.slice(0, index).reduce((value, weight) => value + weight, 0),
  );
  return weights.map((weight, index) => ({
    offset: (prefixes[index]! / sum) * usable + index * gap,
    size: (weight / sum) * usable,
  }));
};

const splitColumns = (area: Rect, gap: number, weights: ReadonlyArray<number>): Rect[] =>
  split(weights, area.width, gap).map(({ offset, size }) => ({
    x: area.x + offset,
    y: area.y,
    width: size,
    height: area.height,
  }));

const splitRows = (area: Rect, gap: number, weights: ReadonlyArray<number>): Rect[] =>
  split(weights, area.height, gap).map(({ offset, size }) => ({
    x: area.x,
    y: area.y + offset,
    width: area.width,
    height: size,
  }));

const pointsPath = (points: ReadonlyArray<Point>) =>
  points
    .map((point, index) => `${index === 0 ? "M" : "L"}${round(point.x)} ${round(point.y)}`)
    .join(" ");

const patternDefs = `
  <pattern id="bit0" width="7" height="6" patternUnits="userSpaceOnUse">
    <rect width="7" height="6" fill="#000000"/>
    <rect x="1" y="1" width="4" height="3" fill="#8c8c8c"/>
    <rect x="1" y="1" width="4" height="1" fill="#ffffff" opacity="0.9"/>
  </pattern>
  <pattern id="bit1" width="9" height="7" patternUnits="userSpaceOnUse">
    <rect width="9" height="7" fill="#000000"/>
    <rect x="1" y="1" width="6" height="3" fill="#999999"/>
    <rect x="1" y="1" width="6" height="1" fill="#ffffff" opacity="0.8"/>
  </pattern>
  <pattern id="cells" width="12" height="9" patternUnits="userSpaceOnUse">
    <rect width="12" height="9" fill="#000000"/>
    <rect x="1" y="1" width="10" height="3" fill="#7f7f7f"/>
    <rect x="1" y="1" width="10" height="0.8" fill="#ffffff" opacity="0.6"/>
    <rect x="6" y="4" width="0.8" height="5" fill="#cccccc" opacity="0.8"/>
  </pattern>
  <pattern id="routes" width="7" height="7" patternUnits="userSpaceOnUse">
    <rect width="7" height="7" fill="#000000"/>
    <rect x="1" width="1.3" height="7" fill="#a6a6a6" opacity="0.8"/>
    <rect x="4" width="0.7" height="7" fill="#ffffff" opacity="0.6"/>
  </pattern>
  <pattern id="mesh" width="24" height="24" patternUnits="userSpaceOnUse">
    <path d="M24 0H0V24" fill="none" stroke="#bfbfbf" stroke-width="0.6" opacity="0.18"/>
  </pattern>`;

const labelFor = (kind: BlockKind, index: number) => {
  if (kind === "sram") return `SRAM_${index}`;
  if (kind === "logic") return `LOGIC_${index}`;
  if (kind === "core") return `CORE_${index}`;
  if (kind === "phy") return `PHY_${index}`;
  if (kind === "pll") return "PLL";
  if (kind === "io") return "IO";
  return "NoC";
};

const frameSvg = (rect: Rect, accent: string) => {
  const x = round(rect.x);
  const y = round(rect.y);
  const width = round(rect.width);
  const height = round(rect.height);
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="#080808" stroke="${accent}" stroke-width="1.3" opacity="0.95"/>
  <rect x="${round(x + 4)}" y="${round(y + 4)}" width="${round(width - 8)}" height="${round(height - 8)}" fill="none" stroke="${accent}" stroke-width="0.6" opacity="0.28"/>
  <rect x="${round(x + 4)}" y="${round(y + 3)}" width="${round(width - 8)}" height="1.5" fill="${accent}" opacity="0.5"/>`;
};

const labelSvg = (rect: Rect, accent: string, label: string) => {
  const labelWidth = Math.max(48, label.length * 9 + 12);
  return `<rect x="${round(rect.x + 8)}" y="${round(rect.y + 6)}" width="${labelWidth}" height="20" fill="#000000" opacity="0.85"/>
  <text x="${round(rect.x + 14)}" y="${round(rect.y + 22)}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="14" letter-spacing="1.2" fill="${accent}" opacity="0.9">${label}</text>`;
};

const bitArray = (rect: Rect, pattern: number, columns: number, rows: number, gap: number) => {
  const columnWeights = Array.from({ length: columns }, () => 1);
  const rowWeights = Array.from({ length: rows }, () => 1);
  const cells = splitColumns(rect, gap, columnWeights).flatMap((column) =>
    splitRows(column, gap, rowWeights).map(
      (cell) =>
        `<rect x="${round(cell.x)}" y="${round(cell.y)}" width="${round(cell.width)}" height="${round(cell.height)}" fill="url(#bit${pattern})" stroke="#333333" stroke-width="0.6"/>`,
    ),
  );
  return cells.join("");
};

const logicRows = (rect: Rect, rows: number, accent: string) => {
  const gap = 4;
  const height = (rect.height - gap * (rows - 1)) / rows;
  const bands = Array.from({ length: rows }, (_, index) => {
    const y = round(rect.y + index * (height + gap));
    return `<rect x="${round(rect.x)}" y="${y}" width="${round(rect.width)}" height="${round(height)}" fill="url(#cells)" stroke="#333333" stroke-width="0.6"/>`;
  }).join("");
  const verticals = [0.26, 0.58, 0.84]
    .map((fraction) => {
      const x = round(rect.x + rect.width * fraction);
      return `<line x1="${x}" y1="${round(rect.y)}" x2="${x}" y2="${round(rect.y + rect.height)}" stroke="${accent}" stroke-width="0.8" opacity="0.35"/>`;
    })
    .join("");
  return `${bands}${verticals}`;
};

const sramBlock = (
  rect: Rect,
  accent: string,
  label: string,
  pattern: number,
  columns: number,
  rows: number,
) => {
  const area = shrink(rect, 14);
  const decoder = 12;
  const array = {
    x: area.x + decoder,
    y: area.y,
    width: area.width - decoder,
    height: area.height - decoder,
  };
  const bits = bitArray(array, pattern, columns, rows, 4);
  const decoderStrip = `<rect x="${round(area.x)}" y="${round(area.y)}" width="${decoder}" height="${round(area.height)}" fill="url(#routes)" stroke="#333333" stroke-width="0.6"/>
  <rect x="${round(area.x)}" y="${round(area.y + area.height - decoder)}" width="${round(area.width)}" height="${decoder}" fill="url(#routes)" stroke="#333333" stroke-width="0.6"/>`;
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const y = round(area.y + 8 + (index * (area.height - 16)) / 12);
    return `<line x1="${round(area.x)}" y1="${y}" x2="${round(area.x + 7)}" y2="${y}" stroke="#cccccc" stroke-width="0.6" opacity="0.45"/>`;
  }).join("");
  return `${frameSvg(rect, accent)}${decoderStrip}${ticks}${bits}${labelSvg(rect, accent, label)}`;
};

const logicBlock = (rect: Rect, accent: string, label: string, rows: number) => {
  const area = shrink(rect, 16);
  const macros = [
    {
      x: area.x + area.width * 0.08,
      y: area.y + area.height * 0.18,
      width: area.width * 0.24,
      height: area.height * 0.2,
      label: "MAC",
    },
    {
      x: area.x + area.width * 0.6,
      y: area.y + area.height * 0.58,
      width: area.width * 0.26,
      height: area.height * 0.2,
      label: "DSP",
    },
  ]
    .map(
      (macro) =>
        `<rect x="${round(macro.x)}" y="${round(macro.y)}" width="${round(macro.width)}" height="${round(macro.height)}" fill="#141414" stroke="${accent}" stroke-width="0.8" opacity="0.9"/><text x="${round(macro.x + 4)}" y="${round(macro.y + 13)}" font-family="ui-monospace, monospace" font-size="9" fill="${accent}" opacity="0.75">${macro.label}</text>`,
    )
    .join("");
  return `${frameSvg(rect, accent)}${logicRows(area, rows, accent)}${macros}${labelSvg(rect, accent, label)}`;
};

const coreBlock = (rect: Rect, accent: string, label: string) => {
  const area = shrink(rect, 18);
  const splitX = area.width * 0.62;
  const logic = { x: area.x, y: area.y, width: splitX - 6, height: area.height };
  const l2 = {
    x: area.x + splitX + 6,
    y: area.y,
    width: area.width - splitX - 6,
    height: area.height,
  };
  const subLabels = ["ALU", "FPU", "L1", "CTRL"];
  const subBlocks = splitColumns(logic, 6, [1, 1])
    .flatMap((column, columnIndex) =>
      splitRows(column, 6, [1, 1]).map((cell, rowIndex) => {
        const subLabel = subLabels[columnIndex * 2 + rowIndex]!;
        return `<rect x="${round(cell.x)}" y="${round(cell.y)}" width="${round(cell.width)}" height="${round(cell.height)}" fill="url(#cells)" stroke="#333333" stroke-width="0.8"/>
        <rect x="${round(cell.x + 4)}" y="${round(cell.y + 4)}" width="38" height="15" fill="#000000" opacity="0.78"/>
        <text x="${round(cell.x + 8)}" y="${round(cell.y + 16)}" font-family="ui-monospace, monospace" font-size="9" letter-spacing="0.8" fill="${accent}" opacity="0.8">${subLabel}</text>`;
      }),
    )
    .join("");
  const clockX = round(logic.x + logic.width * 0.5);
  const clock = `<path d="M${clockX} ${round(logic.y + logic.height)} V${round(logic.y + logic.height * 0.55)} H${round(logic.x + logic.width * 0.2)} M${clockX} ${round(logic.y + logic.height * 0.55)} H${round(logic.x + logic.width * 0.8)} M${clockX} ${round(logic.y + logic.height * 0.55)} V${round(logic.y + logic.height * 0.2)}" fill="none" stroke="#e6e6e6" stroke-width="1.2" opacity="0.55"/>`;
  return `${frameSvg(rect, accent)}${subBlocks}<rect x="${round(l2.x)}" y="${round(l2.y)}" width="${round(l2.width)}" height="${round(l2.height)}" fill="url(#bit0)" stroke="#333333" stroke-width="0.8"/><rect x="${round(l2.x + 4)}" y="${round(l2.y + 4)}" width="36" height="17" fill="#000000" opacity="0.8"/><text x="${round(l2.x + 8)}" y="${round(l2.y + 17)}" font-family="ui-monospace, monospace" font-size="11" fill="#cccccc" opacity="0.85">L2</text>${clock}${labelSvg(rect, accent, label)}`;
};

const phyBlock = (rect: Rect, accent: string, label: string, lanes: number) => {
  const area = shrink(rect, 16);
  const gap = 4;
  const width = (area.width - gap * (lanes - 1)) / lanes;
  const laneSvg = Array.from({ length: lanes }, (_, index) => {
    const x = round(area.x + index * (width + gap));
    return `<rect x="${x}" y="${round(area.y)}" width="${round(width)}" height="${round(area.height - 22)}" fill="url(#routes)" stroke="#333333" stroke-width="0.7"/>`;
  }).join("");
  const pads = Array.from({ length: lanes }, (_, index) => {
    const x = round(area.x + index * (width + gap) + width * 0.25);
    return `<rect x="${x}" y="${round(area.y + area.height - 14)}" width="${round(width * 0.5)}" height="9" fill="#bfbfbf" opacity="0.9"/>`;
  }).join("");
  const clocks = [0.3, 0.7]
    .map((fraction) => {
      const y = round(area.y + area.height * fraction);
      return `<line x1="${round(area.x)}" y1="${y}" x2="${round(area.x + area.width)}" y2="${y}" stroke="${accent}" stroke-width="0.9" opacity="0.4"/>`;
    })
    .join("");
  return `${frameSvg(rect, accent)}${laneSvg}${clocks}${pads}${labelSvg(rect, accent, label)}`;
};

const pllBlock = (rect: Rect, accent: string, label: string) => {
  const area = shrink(rect, 16);
  const cx = round(area.x + area.width / 2);
  const cy = round(area.y + area.height / 2 + 8);
  const radius = Math.min(area.width, area.height) * 0.3;
  const rings = [1, 0.72, 0.45, 0.2]
    .map(
      (scale, index) =>
        `<circle cx="${cx}" cy="${cy}" r="${round(radius * scale)}" fill="none" stroke="${index % 2 === 0 ? accent : "#bfbfbf"}" stroke-width="1.2" opacity="0.65"/>`,
    )
    .join("");
  const caps = Array.from({ length: 6 }, (_, index) => {
    const x = round(area.x + 12 + (index * (area.width - 30)) / 6);
    const y = round(area.y + area.height - 28);
    return `<path d="M${x} ${y} v12 M${round(x + 7)} ${y} v12" stroke="#f2f2f2" stroke-width="1.1" opacity="0.6"/>`;
  }).join("");
  return `${frameSvg(rect, accent)}${rings}<path d="M${round(cx - radius)} ${cy} H${round(cx + radius)} M${cx} ${round(cy - radius)} V${round(cy + radius)}" stroke="#f2f2f2" stroke-width="1" opacity="0.4"/><text x="${cx}" y="${round(cy + radius + 20)}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="${accent}" opacity="0.75">VCO</text>${caps}${labelSvg(rect, accent, label)}`;
};

const ioBlock = (rect: Rect, accent: string, label: string, columns: number, rows: number) => {
  const area = shrink(rect, 16);
  const gap = 4;
  const width = (area.width - gap * (columns - 1)) / columns;
  const height = 14;
  const pins = Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    return `<rect x="${round(area.x + column * (width + gap))}" y="${round(area.y + area.height - (row + 1) * (height + gap))}" width="${round(width)}" height="${height}" fill="#bfbfbf" opacity="0.8"/>`;
  }).join("");
  const traces = Array.from({ length: 8 }, (_, index) => {
    const x = round(area.x + (index * area.width) / 8 + 4);
    return `<line x1="${x}" y1="${round(area.y)}" x2="${x}" y2="${round(area.y + area.height * 0.45)}" stroke="#999999" stroke-width="0.8" opacity="0.55"/>`;
  }).join("");
  const diodes = Array.from({ length: 6 }, (_, index) => {
    const x = round(area.x + 6 + (index * (area.width - 12)) / 6);
    return `<path d="M${x} ${round(area.y + 8)} l7 4 l-7 4 z" fill="none" stroke="${accent}" stroke-width="0.9" opacity="0.55"/>`;
  }).join("");
  return `${frameSvg(rect, accent)}${diodes}${traces}${pins}${labelSvg(rect, accent, label)}`;
};

const nocBlock = (rect: Rect, accent: string, label: string) => {
  const area = shrink(rect, 16);
  const columns = 7;
  const rows = 6;
  const vertical = Array.from({ length: columns }, (_, index) => {
    const x = round(area.x + ((index + 0.5) * area.width) / columns);
    return `<line x1="${x}" y1="${round(area.y)}" x2="${x}" y2="${round(area.y + area.height)}" stroke="${TRACE_COLORS[index % TRACE_COLORS.length]}" stroke-width="1" opacity="0.55"/>`;
  }).join("");
  const horizontal = Array.from({ length: rows }, (_, index) => {
    const y = round(area.y + ((index + 0.5) * area.height) / rows);
    return `<line x1="${round(area.x)}" y1="${y}" x2="${round(area.x + area.width)}" y2="${y}" stroke="${TRACE_COLORS[(index + 2) % TRACE_COLORS.length]}" stroke-width="1" opacity="0.55"/>`;
  }).join("");
  const nodes = Array.from({ length: columns * rows }, (_, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = round(area.x + ((column + 0.5) * area.width) / columns);
    const y = round(area.y + ((row + 0.5) * area.height) / rows);
    return `<rect x="${round(x - 3.5)}" y="${round(y - 3.5)}" width="7" height="7" fill="#080808" stroke="${accent}" stroke-width="0.8" opacity="0.9"/><circle cx="${x}" cy="${y}" r="1.2" fill="#f2f2f2" opacity="0.8"/>`;
  }).join("");
  return `${frameSvg(rect, accent)}${vertical}${horizontal}${nodes}${labelSvg(rect, accent, label)}`;
};

const blockSvg = (
  kind: BlockKind,
  rect: Rect,
  accent: string,
  label: string,
  pattern: number,
  columns: number,
  rows: number,
  lanes: number,
) => {
  if (kind === "sram") return sramBlock(rect, accent, label, pattern, columns, rows);
  if (kind === "logic") return logicBlock(rect, accent, label, rows);
  if (kind === "core") return coreBlock(rect, accent, label);
  if (kind === "phy") return phyBlock(rect, accent, label, lanes);
  if (kind === "pll") return pllBlock(rect, accent, label);
  if (kind === "io") return ioBlock(rect, accent, label, columns, rows);
  return nocBlock(rect, accent, label);
};

const padRing = () =>
  Effect.gen(function* () {
    const top = yield* Effect.forEach(
      Array.from({ length: 50 }, (_, index) => index),
      (index) =>
        Effect.gen(function* () {
          const color = yield* choose(PAD_COLORS);
          const x = round(52 + index * 29.5);
          return `<rect x="${x}" y="26" width="8" height="5" fill="${color}" opacity="0.88"/><rect x="${round(x + 2)}" y="35" width="4" height="5" fill="${yield* choose(PAD_COLORS)}" opacity="0.65"/><line x1="${round(x + 4)}" y1="40" x2="${round(x + 4)}" y2="54" stroke="#999999" stroke-width="0.6" opacity="0.5"/>`;
        }),
    );
    const bottom = yield* Effect.forEach(
      Array.from({ length: 50 }, (_, index) => index),
      (index) =>
        Effect.gen(function* () {
          const color = yield* choose(PAD_COLORS);
          const x = round(52 + index * 29.5);
          return `<rect x="${x}" y="948" width="8" height="5" fill="${color}" opacity="0.88"/><line x1="${round(x + 4)}" y1="931" x2="${round(x + 4)}" y2="948" stroke="#999999" stroke-width="0.6" opacity="0.5"/>`;
        }),
    );
    const sides = yield* Effect.forEach(["left", "right"] as const, (side) =>
      Effect.forEach(
        Array.from({ length: 30 }, (_, index) => index),
        (index) =>
          Effect.gen(function* () {
            const color = yield* choose(PAD_COLORS);
            const y = round(70 + index * 29.5);
            const x = side === "left" ? 30 : 1524;
            return `<rect x="${x}" y="${y}" width="5" height="8" fill="${color}" opacity="0.88"/><line x1="${side === "left" ? 35 : 1518}" y1="${round(y + 4)}" x2="${side === "left" ? 58 : 1510}" y2="${round(y + 4)}" stroke="#999999" stroke-width="0.6" opacity="0.5"/>`;
          }),
      ),
    );
    return [...top, ...bottom, ...sides.flat()];
  });

export const chipSvg = (): Effect.Effect<string> =>
  Effect.gen(function* () {
    const columnWeights = yield* Effect.forEach([0, 1, 2, 3, 4], () => int(18, 34));
    const columns = splitColumns(DIE, 18, columnWeights);

    const blocks = yield* Effect.forEach(columns, (column, columnIndex) =>
      Effect.gen(function* () {
        const rowCount = yield* int(2, 3);
        const rowWeights = yield* Effect.forEach(
          Array.from({ length: rowCount }, (_, index) => index),
          () => int(20, 50),
        );
        const rows = splitRows(column, 14, rowWeights);
        const content = yield* Effect.forEach(rows, (rect, rowIndex) =>
          Effect.gen(function* () {
            const kind = KINDS[columnIndex]?.[rowIndex] ?? "logic";
            const accent = yield* choose(ACCENTS);
            const pattern = yield* int(0, 1);
            const columnsCount = yield* int(2, 4);
            const rowsCount = yield* int(2, 5);
            const lanes = yield* int(5, 9);
            const label = labelFor(kind, columnIndex * 3 + rowIndex);
            return blockSvg(kind, rect, accent, label, pattern, columnsCount, rowsCount, lanes);
          }),
        );
        const horizontalBuses = rows
          .slice(0, -1)
          .map((row, index) => {
            const y = round(row.y + row.height + 7);
            return Array.from({ length: 8 }, (_, line) => {
              const color = TRACE_COLORS[(index + line) % TRACE_COLORS.length];
              return `<line x1="${round(column.x + 10)}" y1="${round(y + line * 1.5)}" x2="${round(column.x + column.width - 10)}" y2="${round(y + line * 1.5)}" stroke="${color}" stroke-width="0.8" opacity="0.5"/>`;
            }).join("");
          })
          .join("");
        return `${content.join("")}${horizontalBuses}`;
      }),
    );

    const verticalBuses = columns
      .slice(0, -1)
      .map((column, index) => {
        const x = round(column.x + column.width + 9);
        return Array.from({ length: 9 }, (_, line) => {
          const color = TRACE_COLORS[(index + line) % TRACE_COLORS.length];
          return `<line x1="${round(x + line * 1.6)}" y1="${DIE.y + 20}" x2="${round(x + line * 1.6)}" y2="${DIE.y + DIE.height - 20}" stroke="${color}" stroke-width="0.8" opacity="0.5"/>`;
        }).join("");
      })
      .join("");

    const pads = yield* padRing();
    const vias = yield* Effect.forEach(
      Array.from({ length: 64 }, (_, index) => index),
      () =>
        Effect.gen(function* () {
          const x = yield* int(DIE.x + 20, DIE.x + DIE.width - 20);
          const y = yield* int(DIE.y + 20, DIE.y + DIE.height - 20);
          const radius = yield* int(2, 4);
          return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#0d0d0d" stroke="#bfbfbf" stroke-width="1.1" opacity="0.85"/><circle cx="${x}" cy="${y}" r="${round(radius * 0.3)}" fill="#000000"/>`;
        }),
    );

    const clockPath = pointsPath([
      { x: 1400, y: 520 },
      { x: 1100, y: 520 },
      { x: 1000, y: 420 },
      { x: 820, y: 420 },
    ]);
    const clock = `<path d="${clockPath}" fill="none" stroke="#e6e6e6" stroke-width="2.2" opacity="0.55"/><path d="${clockPath}" fill="none" stroke="#e6e6e6" stroke-width="6" opacity="0.07"/>`;
    const clockBranches = Array.from({ length: 3 }, (_, index) => {
      const x = 860 + index * 120;
      const y = 420 + index * 34;
      return `<path d="M${x} ${y} H${x + 120}" fill="none" stroke="#e6e6e6" stroke-width="1" opacity="0.4"/><circle cx="${x + 120}" cy="${y}" r="2.5" fill="#e6e6e6" opacity="0.7"/>`;
    }).join("");

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="die" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1a1a1a"/>
      <stop offset="0.5" stop-color="#080808"/>
      <stop offset="1" stop-color="#050505"/>
    </linearGradient>
    <radialGradient id="coreGlow" cx="0.5" cy="0.5" r="0.7">
      <stop offset="0" stop-color="#4d4d4d" stop-opacity="0.4"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.5" r="0.72">
      <stop offset="0.5" stop-color="#000000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000000" stop-opacity="0.45"/>
    </radialGradient>
    ${patternDefs}
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="#000000"/>
  <rect x="${DIE.x}" y="${DIE.y}" width="${DIE.width}" height="${DIE.height}" fill="url(#die)" stroke="#808080" stroke-width="2.5"/>
  <rect x="${DIE.x + 6}" y="${DIE.y + 6}" width="${DIE.width - 12}" height="${DIE.height - 12}" fill="none" stroke="#999999" stroke-width="0.8" opacity="0.5"/>
  <rect x="${round(DIE.x + DIE.width * 0.18)}" y="${round(DIE.y + DIE.height * 0.12)}" width="${round(DIE.width * 0.44)}" height="${round(DIE.height * 0.5)}" fill="url(#coreGlow)"/>
  <rect x="${DIE.x}" y="${DIE.y}" width="${DIE.width}" height="${DIE.height}" fill="url(#mesh)"/>
  <g>${verticalBuses}${blocks.join("")}</g>
  ${clock}${clockBranches}
  <g>${vias.join("")}</g>
  <g>${pads.join("")}</g>
  <rect x="${DIE.x}" y="${DIE.y}" width="${DIE.width}" height="${DIE.height}" fill="url(#vignette)"/>
  <rect x="${DIE.x}" y="${DIE.y}" width="${DIE.width}" height="${DIE.height}" fill="none" stroke="#8c8c8c" stroke-width="1" opacity="0.55"/>
  <path d="M${DIE.x + 6} ${DIE.y + 28} V${DIE.y + 6} H${DIE.x + 28} M${DIE.x + DIE.width - 28} ${DIE.y + 6} H${DIE.x + DIE.width - 6} V${DIE.y + 28} M${DIE.x + 6} ${DIE.y + DIE.height - 28} V${DIE.y + DIE.height - 6} H${DIE.x + 28} M${DIE.x + DIE.width - 28} ${DIE.y + DIE.height - 6} H${DIE.x + DIE.width - 6} V${DIE.y + DIE.height - 28}" fill="none" stroke="#f2f2f2" stroke-width="1.2" opacity="0.5"/>
  <path d="M64 12 H1504 M64 8 V16 M1504 8 V16" stroke="#a6a6a6" stroke-width="1" opacity="0.55"/>
  <path d="M184 12 V16 M784 12 V16 M1384 12 V16" stroke="#a6a6a6" stroke-width="1" opacity="0.4"/>
  <text x="784" y="24" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#cccccc" opacity="0.6">10.4 mm</text>
  <path d="M12 70 V950 M8 70 H16 M8 950 H16" stroke="#a6a6a6" stroke-width="1" opacity="0.55"/>
  <text transform="rotate(-90 16 510)" x="16" y="510" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="#cccccc" opacity="0.6">6.3 mm</text>
  <g font-family="ui-monospace, monospace" font-size="10" fill="#cccccc" opacity="0.6">
    <rect x="470" y="970" width="9" height="9" fill="url(#bit0)" stroke="#e6e6e6" stroke-width="0.8"/>
    <text x="484" y="979">SRAM</text>
    <rect x="560" y="970" width="9" height="9" fill="url(#cells)" stroke="#b3b3b3" stroke-width="0.8"/>
    <text x="574" y="979">LOGIC</text>
    <rect x="660" y="970" width="9" height="9" fill="url(#routes)" stroke="#e6e6e6" stroke-width="0.8"/>
    <text x="674" y="979">PHY</text>
    <line x1="760" y1="974" x2="769" y2="974" stroke="#e6e6e6" stroke-width="1.4"/>
    <line x1="760" y1="978" x2="769" y2="978" stroke="#808080" stroke-width="1.4"/>
    <text x="774" y="979">NoC</text>
  </g>
  <text x="58" y="978" font-family="ui-monospace, monospace" font-size="11" letter-spacing="2" fill="#cccccc" opacity="0.55">YUFU-01 / FLOORPLAN</text>
  <text x="1510" y="978" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" letter-spacing="2" fill="#cccccc" opacity="0.55">REV 2026.12</text>
</svg>`;
  });

const toDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

export const readChipSeed = (now: Date = new Date()): ChipSeed => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    userAgent: navigator.userAgent,
    day: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
  };
};

export const hashChipSeed = (seed: ChipSeed): string =>
  String(Hash.hash([seed.time, seed.timezone, seed.userAgent, seed.day]));

export const generateChipImages = (
  seed: ChipSeed,
  count = 4,
): Effect.Effect<ReadonlyArray<string>> =>
  Effect.forEach(
    Array.from({ length: count }, (_, index) => index),
    (index) =>
      chipSvg().pipe(Effect.map(toDataUrl), Random.withSeed(`${hashChipSeed(seed)}:${index}`)),
  );
