// Built from shared Bklit TypeScript geometry, drawing and scoped lifecycles. MIT; see NOTICE.
// effect-ui/charts/heatmap-engine-entry.ts
import { createChartRuntime } from "@tanstack/charts/runtime";

// effect-ui/chart-core/heatmap/host.ts
import { mountChartRenderer } from "@tanstack/charts/renderer";
import { motion } from "@tanstack/charts/motion";

// effect-ui/chart-core/cartesian/loading-label.ts
function loadingLabel(text) {
  let output = document.createElement("output");
  output.className = "ts-bkm-loading-label-wrap [transition:transform_0.45s_cubic-bezier(0.85,_0,_0.15,_1),_opacity_0.45s_cubic-bezier(0.85,_0,_0.15,_1),_filter_0.45s_cubic-bezier(0.85,_0,_0.15,_1)] data-[hidden]:hidden data-[exiting]:[transform:translateY(30px)] data-[exiting]:opacity-0 data-[exiting]:[filter:blur(2px)]", output.setAttribute("data-slot", "loading-label"), output.setAttribute("aria-live", "polite");
  let length = text.length, cycle = 1 + length * 0.05, end = 100 / cycle, style = document.createElement("style");
  style.textContent = `@keyframes bkm-label-char-${length}{0%{color:var(--bkm-label-color);animation-timing-function:ease-in-out}${end / 2}%{color:var(--bkm-shimmer-color);animation-timing-function:ease-in-out}${end}%,100%{color:var(--bkm-label-color)}}`;
  let content = document.createElement("span");
  content.className = "ts-bkm-loading-label-text select-none";
  for (let [index, char] of text.split("").entries()) {
    let span = document.createElement("span");
    span.className = "ts-bkm-loading-label-char [animation:var(--bkm-label-animation)] [animation-delay:var(--bkm-label-delay)]", span.setAttribute("aria-hidden", "true"), span.textContent = char, span.style.setProperty("--bkm-label-animation", `bkm-label-char-${length} ${cycle}s infinite`), span.style.setProperty("--bkm-label-delay", `${index / length}s`), content.append(span);
  }
  let accessible = document.createElement("span");
  return accessible.textContent = text, accessible.className = "absolute [width:1px] [height:1px] [margin:-1px] p-0 overflow-hidden [clip-path:inset(50%)] whitespace-nowrap border-0", content.append(accessible), output.append(style, content), {
    element: output,
    update: (shown, exiting) => {
      output.toggleAttribute("data-hidden", !shown || text.trim() === ""), output.toggleAttribute("data-exiting", exiting);
    }
  };
}

// effect-ui/chart-core/cartesian/tooltip-box-geometry.ts
function tooltipBoxTarget(props, size) {
  let offset = props.offset ?? 16, flipped = props.x + size.width + offset > props.containerWidth;
  return {
    left: Math.max(0, Math.min(flipped ? props.x - offset - size.width : props.x + offset, props.containerWidth - size.width)),
    top: Math.max(offset, Math.min(props.y - size.height / 2, props.containerHeight - size.height - offset)),
    flipped
  };
}

// effect-ui/chart-core/heatmap/keyboard.ts
var gridTarget = function(points, current, key, columns, rows) {
  let step = steps.get(key);
  if (step === void 0)
    return;
  let column = current.datum.column + step[0], row = current.datum.row + step[1];
  while (column >= 0 && column < columns && row >= 0 && row < rows) {
    let target = points.find((point) => point.datum.column === column && point.datum.row === row);
    if (target !== void 0)
      return target;
    column += step[0], row += step[1];
  }
  return current;
}, steps = /* @__PURE__ */ new Map([
  ["ArrowDown", [0, 1]],
  ["ArrowLeft", [-1, 0]],
  ["ArrowRight", [1, 0]],
  ["ArrowUp", [0, -1]]
]);

// effect-ui/chart-core/heatmap/context.ts
var DEFAULT_MARGIN = { bottom: 0, left: 40, right: 16, top: 28 };

// effect-ui/chart-core/heatmap/calendar-date.ts
import { DateTime } from "effect";
var copyCalendarDate = (date) => DateTime.toDateUtc(DateTime.makeUnsafe(date)), localCalendarDate = (year, zeroBasedMonth, day) => DateTime.toDateUtc(DateTime.makeZonedUnsafe({
  year: year >= 0 && year <= 99 ? 1900 + year : year,
  month: zeroBasedMonth + 1,
  day,
  hour: 0,
  minute: 0,
  second: 0,
  millisecond: 0
}, { timeZone: DateTime.zoneMakeLocal(), adjustForTimeZone: !0 }));

// effect-ui/chart-core/heatmap/calendar.ts
var MS_PER_SECOND = 1000, HEATMAP_MONTHS_ONE_YEAR = 12, HEATMAP_MONTHS_SIX = 6;
var HOURS_PER_DAY = 24, MINUTES_PER_HOUR = 60, SECONDS_PER_MINUTE = 60, DAYS_PER_WEEK = 7, MS_PER_WEEK = HOURS_PER_DAY * MINUTES_PER_HOUR * SECONDS_PER_MINUTE * MS_PER_SECOND * DAYS_PER_WEEK, DEFAULT_MIN_DAYS_IN_FIRST_WEEK = 4, getHeatmapCalendarRangeStart = (today, months) => {
  let monthOffset = months === HEATMAP_MONTHS_SIX ? months : months - 1, start = localCalendarDate(today.getFullYear(), today.getMonth() - monthOffset, 1);
  return start.setHours(0, 0, 0, 0), start;
};
var getHeatmapWeekStartSunday = (date) => {
  let sunday = copyCalendarDate(date);
  return sunday.setDate(sunday.getDate() - sunday.getDay()), sunday.setHours(0, 0, 0, 0), sunday;
};
var countHeatmapWeekDaysOnOrAfter = (weekStart, threshold) => {
  let day = copyCalendarDate(weekStart);
  day.setHours(0, 0, 0, 0);
  let cutoff = copyCalendarDate(threshold);
  cutoff.setHours(0, 0, 0, 0);
  let count = 0;
  for (let i = 0;i < DAYS_PER_WEEK; i += 1) {
    if (day >= cutoff)
      count += 1;
    day.setDate(day.getDate() + 1);
  }
  return count;
}, getHeatmapWeekStartAlignedToRange = (rangeStart, minDaysInFirstWeek = DEFAULT_MIN_DAYS_IN_FIRST_WEEK) => {
  let startDate = getHeatmapWeekStartSunday(rangeStart), weekEnd = copyCalendarDate(startDate);
  if (weekEnd.setDate(weekEnd.getDate() + (DAYS_PER_WEEK - 1)), rangeStart >= startDate && rangeStart <= weekEnd)
    return startDate;
  while (countHeatmapWeekDaysOnOrAfter(startDate, rangeStart) < minDaysInFirstWeek)
    startDate.setDate(startDate.getDate() + DAYS_PER_WEEK);
  return startDate;
};

// effect-ui/chart-core/heatmap/columns.ts
var rotateHeatmapColumnBins = (columns, weekStartDay = 0) => {
  if (weekStartDay === 0)
    return columns;
  return columns.map((column) => ({
    ...column,
    bins: [...column.bins.slice(weekStartDay), ...column.bins.slice(0, weekStartDay)]
  }));
}, getHeatmapColumnMonthAnchor = (column) => {
  for (let bin of column.bins)
    if (bin.date.getDate() === 1)
      return bin.date;
  let [firstBin] = column.bins;
  if (firstBin === void 0)
    return null;
  let firstDate = firstBin.date;
  return localCalendarDate(firstDate.getFullYear(), firstDate.getMonth(), 1);
}, getHeatmapColumnStartDate = (column) => column.bins[0]?.date, getHeatmapColumnEndDate = (column) => column.bins.at(-1)?.date, readHeatmapLastColumnEnd = (columns) => {
  let lastColumn = columns.at(-1);
  if (!lastColumn)
    return;
  return getHeatmapColumnEndDate(lastColumn);
}, getHeatmapTimeExtent = (columns) => {
  if (columns.length === 0)
    return null;
  let [firstColumn] = columns;
  if (firstColumn === void 0)
    return null;
  let start = getHeatmapColumnStartDate(firstColumn), end = readHeatmapLastColumnEnd(columns);
  if (!(start && end))
    return null;
  return [start, end];
}, filterHeatmapColumns = (columns, xDomain) => {
  if (!xDomain)
    return columns;
  let start = Math.min(xDomain[0].getTime(), xDomain[1].getTime()), end = Math.max(xDomain[0].getTime(), xDomain[1].getTime());
  return columns.filter((column) => {
    let weekStartDate = getHeatmapColumnStartDate(column), weekEndDate = getHeatmapColumnEndDate(column);
    if (!weekStartDate || !weekEndDate)
      return !1;
    let weekStart = weekStartDate.getTime();
    return weekEndDate.getTime() >= start && weekStart <= end;
  });
}, isHeatmapGhostBin = (bin, range) => {
  let time = bin.date.getTime();
  if (range.end && time > range.end.getTime())
    return !0;
  if (range.start && time < range.start.getTime())
    return !0;
  return !1;
}, matchHeatmapCalendarRangeStart = (gridStart, today) => {
  for (let months of [HEATMAP_MONTHS_SIX, HEATMAP_MONTHS_ONE_YEAR]) {
    let rangeStart = getHeatmapCalendarRangeStart(today, months), alignedStart = getHeatmapWeekStartAlignedToRange(rangeStart);
    if (gridStart.getTime() === alignedStart.getTime())
      return rangeStart;
  }
  return;
}, inferHeatmapCalendarRangeStart = (columns, currentDate) => {
  if (columns.length === 0)
    return null;
  let [firstColumn] = columns, gridStart = firstColumn === void 0 ? void 0 : getHeatmapColumnStartDate(firstColumn);
  if (!gridStart)
    return null;
  let today = copyCalendarDate(currentDate);
  return today.setHours(0, 0, 0, 0), matchHeatmapCalendarRangeStart(gridStart, today) ?? null;
}, readHeatmapDisplayGridBase = (columns, currentDate) => {
  let extent = getHeatmapTimeExtent(columns);
  if (!extent)
    return;
  let today = copyCalendarDate(currentDate);
  today.setHours(0, 0, 0, 0);
  let [firstColumn] = columns, gridStart = firstColumn === void 0 ? void 0 : getHeatmapColumnStartDate(firstColumn);
  if (!gridStart)
    return;
  return { extent, gridStart, today };
}, resolveInferredHeatmapDisplayRange = (inferredStart, extentEnd, today) => {
  if (inferredStart && extentEnd.getTime() >= today.getTime())
    return { end: today, start: inferredStart };
  return { end: null, start: null };
}, resolveHeatmapDisplayRange = (columns, currentDate) => {
  if (columns.length === 0)
    return { end: null, start: null };
  let base = readHeatmapDisplayGridBase(columns, currentDate);
  if (!base)
    return { end: null, start: null };
  let inferredStart = inferHeatmapCalendarRangeStart(columns, currentDate);
  return resolveInferredHeatmapDisplayRange(inferredStart ?? void 0, base.extent[1], base.today);
};

// effect-ui/chart-core/heatmap/day-labels.ts
var HEATMAP_DAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat"
];
var getHeatmapDayLabels = (weekStartDay = 0) => {
  if (weekStartDay === 0)
    return HEATMAP_DAY_LABELS;
  return [
    ...HEATMAP_DAY_LABELS.slice(weekStartDay),
    ...HEATMAP_DAY_LABELS.slice(0, weekStartDay)
  ];
}, formatHeatmapYAxisLabel = (label, labelFormat) => labelFormat === "initial" ? label.charAt(0) : label, shouldShowHeatmapYAxisTick = (row, tickFilter) => {
  switch (tickFilter) {
    case "all":
      return !0;
    case "odd":
      return row % 2 === 1;
    case "even":
      return row % 2 === 0;
    default:
      return row % 2 === 1;
  }
};

// effect-ui/chart-core/heatmap/contribution-level.ts
var getHeatmapContributionLevel = (count) => {
  if (count <= 0)
    return 0;
  if (count === 1)
    return 1;
  if (count === 2)
    return 2;
  if (count === 3)
    return 3;
  return 4;
};

// effect-ui/chart-core/heatmap/colors.ts
var HEATMAP_LEVEL_CSS_VARS = [
  "var(--chart-scale-01)",
  "var(--chart-scale-02)",
  "var(--chart-scale-03)",
  "var(--chart-scale-04)",
  "var(--chart-scale-05)"
], HEATMAP_DEFAULT_LEVEL_COLORS = HEATMAP_LEVEL_CSS_VARS, HEATMAP_DEFAULT_LEVEL_STYLES = [
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[0], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[1], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[2], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[3], fillMode: "solid", pattern: "none" },
  { color: HEATMAP_DEFAULT_LEVEL_COLORS[4], fillMode: "solid", pattern: "none" }
], heatmapLevelPatternId = (level) => `heatmap-level-${level}`, CROSS_PATTERN_DEFAULT_SCALE = 1.33, isHeatmapLevelPattern = (style) => style.fillMode === "pattern" && style.pattern !== void 0 && style.pattern !== "none", heatmapPatternStrokeFallback = (color) => `color-mix(in oklch, ${color} 45%, white)`, heatmapLevelPatternRenderOptions = (style) => {
  let preset = style.pattern ?? "diagonal", defaultScale = 1;
  if (preset === "cross")
    defaultScale = CROSS_PATTERN_DEFAULT_SCALE;
  let patternColorTrimmed = style.patternColor?.trim() ?? "", patternFillTrimmed = style.patternFill?.trim() ?? "", patternTileBackgroundTrimmed = style.patternTileBackground?.trim() ?? "", fallbackColor = preset === "accent" ? "#e879f9" : heatmapPatternStrokeFallback(style.color);
  return {
    color: patternColorTrimmed === "" ? fallbackColor : patternColorTrimmed,
    ...style.patternComplement === void 0 ? {} : { complement: style.patternComplement },
    ...style.patternDotsFill === void 0 ? {} : { dotFill: style.patternDotsFill },
    ...patternFillTrimmed === "" ? {} : { fill: patternFillTrimmed },
    ...style.patternRadius === void 0 ? {} : { radius: style.patternRadius },
    scale: style.patternScale ?? defaultScale,
    ...style.patternStrokeWidth === void 0 ? {} : { strokeWidth: style.patternStrokeWidth },
    tileBackground: patternTileBackgroundTrimmed === "" ? style.color : patternTileBackgroundTrimmed
  };
}, heatmapLevelCellFillOpacity = (style) => {
  if (!isHeatmapLevelPattern(style))
    return 1;
  return style.patternOpacity ?? 1;
}, levelStylesFromColors = (levelColors) => [
  { color: levelColors[0], fillMode: "solid", pattern: "none" },
  { color: levelColors[1], fillMode: "solid", pattern: "none" },
  { color: levelColors[2], fillMode: "solid", pattern: "none" },
  { color: levelColors[3], fillMode: "solid", pattern: "none" },
  { color: levelColors[4], fillMode: "solid", pattern: "none" }
], resolveHeatmapLevelStyles = (levelColors, levelStyles) => {
  if (levelStyles)
    return levelStyles;
  if (levelColors)
    return levelStylesFromColors(levelColors);
  return HEATMAP_DEFAULT_LEVEL_STYLES;
}, buildHeatmapColorScaleFromStyles = (levelStyles) => (count) => {
  let level = getHeatmapContributionLevel(count ?? 0);
  return levelStyles[level]?.color ?? levelStyles[0].color;
};
var buildHeatmapFillScale = (levelStyles) => (count) => {
  let level = getHeatmapContributionLevel(count ?? 0), style = levelStyles[level] ?? levelStyles[0];
  if (isHeatmapLevelPattern(style))
    return `url(#${heatmapLevelPatternId(level)})`;
  return style.color;
}, defaultHeatmapColorScale = buildHeatmapColorScaleFromStyles(HEATMAP_DEFAULT_LEVEL_STYLES), defaultHeatmapFillScale = buildHeatmapFillScale(HEATMAP_DEFAULT_LEVEL_STYLES);

// effect-ui/chart-core/heatmap/separators.ts
var normalizeHeatmapSeparatorConfig = (config) => {
  if (!config)
    return null;
  if ((config.groupBy ?? "every") === "quarter")
    return { groupBy: "quarter", spacing: config.spacing ?? 0 };
  if ((config.every ?? 0) <= 0)
    return null;
  return {
    ...config.every === void 0 ? {} : { every: config.every },
    groupBy: "every",
    spacing: config.spacing ?? 0
  };
}, getHeatmapSeparatorColumnIndices = (columnCount, every) => {
  if (every <= 0 || columnCount <= every)
    return [];
  let indices = [];
  for (let columnIndex = every;columnIndex < columnCount; columnIndex += every)
    indices.push(columnIndex);
  return indices;
}, MONTHS_PER_QUARTER = 3, getCalendarQuarter = (date) => Math.floor(date.getMonth() / MONTHS_PER_QUARTER) + 1, QUARTER_1_START_MONTH = 0, QUARTER_2_START_MONTH = MONTHS_PER_QUARTER, QUARTER_3_START_MONTH = QUARTER_2_START_MONTH + MONTHS_PER_QUARTER, QUARTER_4_START_MONTH = QUARTER_3_START_MONTH + MONTHS_PER_QUARTER, CALENDAR_QUARTER_START_MONTHS = [
  QUARTER_1_START_MONTH,
  QUARTER_2_START_MONTH,
  QUARTER_3_START_MONTH,
  QUARTER_4_START_MONTH
], collectQuarterStartDatesForYear = (year, startTime, endTime) => {
  let dates = [];
  for (let month of CALENDAR_QUARTER_START_MONTHS) {
    let date = localCalendarDate(year, month, 1);
    if (date.setHours(0, 0, 0, 0), date.getTime() > startTime && date.getTime() <= endTime)
      dates.push(date);
  }
  return dates;
}, getCalendarQuarterStartDatesBetween = (gridStart, gridEnd) => {
  let startTime = gridStart.getTime(), endTime = gridEnd.getTime(), dates = [];
  for (let year = gridStart.getFullYear();year <= gridEnd.getFullYear(); year += 1)
    dates.push(...collectQuarterStartDatesForYear(year, startTime, endTime));
  return dates;
}, findHeatmapColumnIndexForDate = (columns, date) => {
  let target = copyCalendarDate(date);
  target.setHours(0, 0, 0, 0);
  let targetTime = target.getTime(), columnIndex = columns.findIndex((column) => {
    let weekStart = getHeatmapColumnStartDate(column), weekEnd = getHeatmapColumnEndDate(column);
    if (!(weekStart && weekEnd))
      return !1;
    return weekStart.setHours(0, 0, 0, 0), weekEnd.setHours(0, 0, 0, 0), targetTime >= weekStart.getTime() && targetTime <= weekEnd.getTime();
  });
  return columnIndex === -1 ? void 0 : columnIndex;
}, resolveQuarterRangeStart = (columns, extentStart, currentDate) => resolveHeatmapDisplayRange(columns, currentDate).start ?? inferHeatmapCalendarRangeStart(columns, currentDate) ?? extentStart, createQuarterSeparatorSeed = (quarterRangeStart) => {
  let quarter = getCalendarQuarter(quarterRangeStart);
  return { groups: [
    {
      label: `Q${quarter}`,
      quarter,
      startColumnIndex: 0,
      startDate: quarterRangeStart,
      year: quarterRangeStart.getFullYear()
    }
  ], usedColumns: /* @__PURE__ */ new Set([0]) };
}, appendQuarterSeparatorGroup = (params) => {
  let { columns, groups, quarterStart, usedColumns } = params, columnIndex = findHeatmapColumnIndexForDate(columns, quarterStart);
  if (columnIndex !== void 0 && columnIndex !== 0 && !usedColumns.has(columnIndex)) {
    usedColumns.add(columnIndex);
    let quarter = getCalendarQuarter(quarterStart);
    groups.push({
      label: `Q${quarter}`,
      quarter,
      startColumnIndex: columnIndex,
      startDate: quarterStart,
      year: quarterStart.getFullYear()
    });
  }
}, appendQuarterSeparatorGroups = (params) => {
  let { columns, gridEnd, groups, quarterRangeStart, usedColumns } = params, quarterStarts = getCalendarQuarterStartDatesBetween(quarterRangeStart, gridEnd);
  for (let quarterStart of quarterStarts)
    appendQuarterSeparatorGroup({ columns, groups, quarterStart, usedColumns });
}, buildHeatmapQuarterSeparatorGroups = (columns, currentDate) => {
  if (columns.length === 0)
    return [];
  let extent = getHeatmapTimeExtent(columns);
  if (!extent)
    return [];
  let quarterRangeStart = resolveQuarterRangeStart(columns, extent[0], currentDate), { groups, usedColumns } = createQuarterSeparatorSeed(quarterRangeStart);
  return appendQuarterSeparatorGroups({
    columns,
    gridEnd: extent[1],
    groups,
    quarterRangeStart,
    usedColumns
  }), groups.sort((groupA, groupB) => groupA.startColumnIndex - groupB.startColumnIndex), groups;
}, resolveQuarterSeparatorLayout = (config, columns, currentDate) => {
  let groups = buildHeatmapQuarterSeparatorGroups(columns, currentDate);
  if (groups.length === 0)
    return null;
  let atColumns = [];
  for (let group of groups)
    if (group.startColumnIndex > 0)
      atColumns.push(group.startColumnIndex);
  return { atColumns, groups, spacing: config.spacing };
}, resolveHeatmapSeparatorLayout = (config, columns, currentDate) => {
  if (!config)
    return null;
  if (config.groupBy === "quarter")
    return resolveQuarterSeparatorLayout(config, columns, currentDate);
  let every = config.every ?? 0;
  if (every <= 0)
    return null;
  return { atColumns: getHeatmapSeparatorColumnIndices(columns.length, every), groups: [], spacing: config.spacing };
}, getHeatmapSeparatorLineY = ({
  innerHeight,
  marginTop,
  startOffset,
  paddingY = 0
}) => {
  let y1 = (startOffset ?? marginTop) - marginTop + paddingY;
  return { y1, y2: Math.max(innerHeight - paddingY, y1) };
}, DEFAULT_DASHED_STROKE_DASHARRAY = "4,4", resolveHeatmapSeparatorStrokeDasharray = (strokeStyle = "solid", strokeDasharray) => {
  if (strokeStyle !== "dashed")
    return;
  return strokeDasharray ?? DEFAULT_DASHED_STROKE_DASHARRAY;
}, DEFAULT_GRADIENT_STOP_OPACITY = 1, buildHeatmapSeparatorGradientStops = (gradient, strokeOpacity = 1) => {
  let scaleOpacity = (value, fallback = DEFAULT_GRADIENT_STOP_OPACITY) => (value ?? fallback) * strokeOpacity;
  if (gradient.via !== void 0)
    return [
      { color: gradient.from, offset: "0%", opacity: scaleOpacity(gradient.fromOpacity) },
      { color: gradient.via, offset: "50%", opacity: scaleOpacity(gradient.viaOpacity) },
      { color: gradient.to, offset: "100%", opacity: scaleOpacity(gradient.toOpacity) }
    ];
  return [
    { color: gradient.from, offset: "0%", opacity: scaleOpacity(gradient.fromOpacity) },
    { color: gradient.to, offset: "100%", opacity: scaleOpacity(gradient.toOpacity) }
  ];
};

// effect-ui/chart-core/heatmap/definition.ts
import { defineChart } from "@tanstack/charts/scene";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";

// effect-ui/chart-core/live-line/tooltip.ts
import { orderChartTooltipPoints, resolveChartTooltipAnchor } from "@tanstack/charts/tooltip/model";

// effect-ui/chart-core/live-line/placement.ts
import { resolveChartTooltipPlacement } from "@tanstack/charts/tooltip/model";
var familyTooltipPlacement = function(mode, bottomInset) {
  return {
    id: "heatmap-live-tooltip-placement",
    create: ({ element, schedulePosition }) => {
      let size, observer = new ResizeObserver((entries) => {
        let box = entries.at(-1)?.borderBoxSize[0];
        if (box !== void 0 && box.inlineSize > 0 && box.blockSize > 0)
          size = { width: Math.round(box.inlineSize), height: Math.round(box.blockSize) }, schedulePosition();
      });
      return observer.observe(element), element.classList.add("bottom-auto", "m-0", "absolute", "right-auto", "z-[1]", "left-[var(--bkm-tooltip-left)]", "top-[var(--bkm-tooltip-top)]", "w-max"), {
        destroy: () => observer.disconnect(),
        update: () => {},
        hide: () => {},
        position: ({ anchor, placement, offset = 16, scene }) => {
          let measured = size ??= { width: element.offsetWidth, height: element.offsetHeight };
          if (mode === "heatmap") {
            let target = tooltipBoxTarget({
              x: anchor.x,
              y: anchor.y,
              containerWidth: scene.width,
              containerHeight: scene.height - bottomInset,
              offset
            }, measured);
            element.style.setProperty("--bkm-tooltip-left", `${target.left}px`), element.style.setProperty("--bkm-tooltip-top", `${target.top}px`), element.dataset.placement = target.flipped ? "left" : "right";
          } else {
            let resolved = resolveChartTooltipPlacement(anchor, measured, { left: 0, top: 0, right: scene.width, bottom: scene.height }, placement, offset);
            element.style.setProperty("--bkm-tooltip-left", `${resolved.left}px`), element.style.setProperty("--bkm-tooltip-top", `${resolved.top}px`), element.dataset.placement = resolved.placement;
          }
          return !0;
        }
      };
    }
  };
};

// effect-ui/chart-core/live-line/tooltip.ts
var liveTooltip = function(id, lifecycle = {}) {
  return {
    id: "bklit-native-tooltip",
    __chartExtensionType: "tooltip",
    __chartTooltipHost: "dom",
    create(context) {
      let found = context.container.ownerDocument.getElementById(id);
      if (!(found instanceof HTMLElement))
        throw TypeError("Native tooltip requires its committed native body");
      let element = found, view = element.ownerDocument.defaultView, options = {}, painted, anchor = null, frame, hideTimer, position = () => {
        if (painted === void 0 || anchor === null)
          return;
        portal.position({
          scene: painted.scene,
          surface: painted.surface,
          anchor,
          ...options.placement === void 0 ? {} : { placement: options.placement },
          ...options.offset === void 0 ? {} : { offset: options.offset }
        });
      }, schedulePosition = () => {
        if (painted === void 0 || anchor === null || frame !== void 0)
          return;
        frame = view?.requestAnimationFrame(() => {
          frame = void 0, position();
        });
      }, portal = familyTooltipPlacement(lifecycle.placement ?? "live", lifecycle.bottomInset ?? 0).create({ container: context.container, element, schedulePosition }, {}), observer = view?.ResizeObserver === void 0 ? void 0 : new view.ResizeObserver(schedulePosition);
      observer?.observe(element), element.classList.add(...nativeTooltipClasses.split(" ")), element.setAttribute("role", "status"), element.setAttribute("aria-live", "polite"), element.hidden = !0;
      let hideNow = () => {
        if (painted = void 0, anchor = null, lifecycle.notifyBody !== !1)
          context.bodyChange()?.(null);
        portal.hide?.(), element.hidden = !0;
      };
      return {
        update: (next) => {
          options = next;
        },
        paint: (next) => {
          if (hideTimer !== void 0)
            view?.clearTimeout(hideTimer);
          hideTimer = void 0, painted = next;
          let snapshot = context.motion?.beforePaint(element);
          element.hidden = !1, element.className = options.className ? `ts-chart-tooltip ${nativeTooltipClasses} ${options.className}` : `ts-chart-tooltip ${nativeTooltipClasses}`, element.classList.add("[visibility:hidden]");
          let points = orderChartTooltipPoints(next.points, next.scene, options.sort);
          if (lifecycle.notifyBody !== !1)
            context.bodyChange()?.({
              element,
              points,
              primaryPoint: next.point,
              pinned: next.pinned,
              dismiss: context.dismiss,
              content: { rows: [] }
            });
          if (anchor = resolveChartTooltipAnchor(next.point, points, next.scene, next.pointer, options, next.focus), element.dataset.sticky = String(next.pinned), position(), element.classList.remove("[visibility:hidden]"), snapshot !== void 0)
            context.motion?.afterPaint(element, snapshot, options.motion);
        },
        hide: () => {
          if (hideTimer !== void 0)
            return;
          if ((lifecycle.holdMs ?? 0) > 0 && view !== null)
            hideTimer = view?.setTimeout(() => {
              hideTimer = void 0, hideNow();
            }, lifecycle.holdMs);
          else
            hideNow();
        },
        contains: (target) => target instanceof Node && element.contains(target),
        destroy: () => {
          if (hideTimer !== void 0)
            view?.clearTimeout(hideTimer);
          if (hideNow(), observer?.disconnect(), portal.destroy(), frame !== void 0)
            view?.cancelAnimationFrame(frame);
          context.motion?.destroy(element);
        }
      };
    }
  };
}, nativeTooltipClasses = "absolute z-[1] max-w-none p-0 border-none rounded-none bg-transparent text-inherit shadow-none [font:inherit] pointer-events-none [overflow-wrap:anywhere] select-none data-[sticky=true]:pointer-events-auto data-[sticky=true]:select-text bottom-auto m-0 right-auto w-max left-[var(--bkm-tooltip-left)] top-[var(--bkm-tooltip-top)]";

// effect-ui/chart-core/heatmap/focus.ts
import { findNearestPoint } from "@tanstack/charts/scene";
var createHeatmapFocus = (getScene) => ({
  group: (_points, context) => [context.point],
  navigation: (points) => points,
  resolve: (_points, { x, y }) => {
    let scene = getScene(), point = scene === null ? null : findNearestPoint(scene, x, y, 0);
    return point === null ? [] : [point];
  }
});

// effect-ui/chart-core/kit/guards.ts
var isNumber = (value) => typeof value === "number", isString = (value) => typeof value === "string", isFunction = (value) => typeof value === "function", hasText = (text) => text !== void 0 && text !== null && text !== "", isFiniteNumber = (value) => isNumber(value) && Number.isFinite(value), leadingFloat = (text) => Number.parseFloat(text), isRecord = (value) => typeof value === "object" && value !== null;

// effect-ui/chart-core/kit/motion/easing.ts
var cubicBezier = function(x1, y1, x2, y2) {
  let ax = 3 * x1 - 3 * x2 + 1, bx = 3 * x2 - 6 * x1, cx = 3 * x1, ay = 3 * y1 - 3 * y2 + 1, by = 3 * y2 - 6 * y1, cy = 3 * y1, sampleX = (t) => ((ax * t + bx) * t + cx) * t, sampleY = (t) => ((ay * t + by) * t + cy) * t, slopeX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0)
      return 0;
    if (x >= 1)
      return 1;
    let t = x;
    for (let i = 0;i < 8; i += 1) {
      let err = sampleX(t) - x;
      if (Math.abs(err) < 0.00001)
        return sampleY(t);
      let d = slopeX(t);
      if (Math.abs(d) < 0.000001)
        break;
      t -= err / d;
    }
    let lo = 0, hi = 1;
    t = x;
    for (let i = 0;i < 20; i += 1) {
      let v = sampleX(t);
      if (Math.abs(v - x) < 0.00001)
        break;
      if (v < x)
        lo = t;
      else
        hi = t;
      t = (lo + hi) / 2;
    }
    return sampleY(t);
  };
};
var REVEAL_BEZIER = [0.85, 0, 0.15, 1], REVEAL_EASING = cubicBezier(...REVEAL_BEZIER), REVEAL_CSS_EASE = `cubic-bezier(${REVEAL_BEZIER.join(",")})`;

// effect-ui/chart-core/kit/motion/resume-enter.ts
var resumeEnter = function(plan, enterAt, now) {
  if (enterAt === null)
    return !1;
  let local = now - enterAt - plan.delay;
  if (local >= plan.duration)
    return !1;
  if (local <= 0)
    return {
      delay: -local,
      transition: { type: "tween", duration: plan.duration, easing: plan.easing }
    };
  let done = local / plan.duration, from = plan.easing(done), rest = 1 - from;
  return {
    delay: 0,
    transition: {
      type: "tween",
      duration: plan.duration - local,
      easing: (t) => rest < 0.000001 ? t : (plan.easing(done + (1 - done) * t) - from) / rest
    }
  };
};

// effect-ui/chart-core/heatmap/motion.ts
var HEATMAP_DEFAULT_ENTER_EASE = [0.85, 0, 0.916, 0.282];
var HEATMAP_LOADING_CONCEAL_MS = 450, HEATMAP_ENTER_STAGGER_SPREAD = 0.6, HEATMAP_HOVER_TRANSITION_MS = 220, HEATMAP_RESTART_MS = 340, SETTLED_OPACITY = 0.999, HEATMAP_READY_EASE = cubicBezier(0.4, 0, 0.2, 1), PARK_MILLER_MODULUS = 2147483647, PARK_MILLER_MODULUS_MINUS_ONE = 2147483646, PARK_MILLER_MULTIPLIER = 16807, seededRandom = (seed) => {
  let state = seed % PARK_MILLER_MODULUS;
  if (state <= 0)
    state += PARK_MILLER_MODULUS_MINUS_ONE;
  return () => (state = state * PARK_MILLER_MULTIPLIER % PARK_MILLER_MODULUS, (state - 1) / PARK_MILLER_MODULUS_MINUS_ONE);
}, HEATMAP_SEED_COLUMN_FACTOR = 1009, HEATMAP_SEED_ROW_FACTOR = 9176, HEATMAP_REVEAL_EPOCH_SALT = 524287, HEATMAP_MIN_ENTER_STAGGER_SCALE = 0.25, HEATMAP_MAX_ENTER_FADE_SEC = 0.45, HEATMAP_FADE_DURATION_FRACTION = 0.3, heatmapCellSeed = (column, row) => column * HEATMAP_SEED_COLUMN_FACTOR + row * HEATMAP_SEED_ROW_FACTOR, computeHeatmapEnterFadeDelayMs = (params) => {
  let seed = heatmapCellSeed(params.column, params.row) + params.revealEpoch * HEATMAP_REVEAL_EPOCH_SALT, random = seededRandom(seed), fadeMs = params.fadeDurationSec * 1000, spreadMs = Math.max(0, params.animationDurationMs - fadeMs) * HEATMAP_ENTER_STAGGER_SPREAD * Math.max(params.enterStaggerScale, HEATMAP_MIN_ENTER_STAGGER_SCALE);
  return random() * spreadMs;
}, resolveHeatmapEnterFadeDurationSec = (enterTransition, animationDurationMs) => {
  if (enterTransition?.duration !== void 0)
    return enterTransition.duration;
  return Math.min(HEATMAP_MAX_ENTER_FADE_SEC, animationDurationMs / 1000 * HEATMAP_FADE_DURATION_FRACTION);
}, isBezierTuple = (ease) => Array.isArray(ease) && ease.length === 4 && ease.every((point) => Number.isFinite(point)), cellEnterCurve = (enter, delayMs, durationMs, cutMs) => {
  let total = cutMs + HEATMAP_HOVER_TRANSITION_MS, restarts = HEATMAP_RESTART_MS < cutMs, atRestart = enter(Math.max(0, HEATMAP_RESTART_MS - delayMs) / durationMs), valueAtCut = restarts ? atRestart + (1 - atRestart) * enter(Math.max(0, cutMs - HEATMAP_RESTART_MS - delayMs) / durationMs) : enter(Math.max(0, cutMs - delayMs) / durationMs), at = (t) => {
    let ms = t * total;
    if (ms >= cutMs)
      return valueAtCut + (1 - valueAtCut) * HEATMAP_READY_EASE((ms - cutMs) / HEATMAP_HOVER_TRANSITION_MS);
    if (!restarts || ms < HEATMAP_RESTART_MS)
      return enter(Math.max(0, ms - delayMs) / durationMs);
    return atRestart + (1 - atRestart) * enter(Math.max(0, ms - HEATMAP_RESTART_MS - delayMs) / durationMs);
  };
  return (t) => {
    let v = at(t);
    return v >= SETTLED_OPACITY ? 1 : v;
  };
}, createHeatmapCellMotion = (params) => {
  if (!params.animate || params.animationDuration <= 0)
    return !1;
  let fadeDurationSec = resolveHeatmapEnterFadeDurationSec(params.enterTransition, params.animationDuration), durationMs = fadeDurationSec * 1000, ease = params.enterTransition?.ease, easing = cubicBezier(...isBezierTuple(ease) ? ease : HEATMAP_DEFAULT_ENTER_EASE), { clock } = params, delayOf = (datum) => computeHeatmapEnterFadeDelayMs({
    animationDurationMs: params.animationDuration,
    column: datum.column,
    enterStaggerScale: params.enterStaggerScale,
    fadeDurationSec,
    revealEpoch: params.revealEpoch,
    row: datum.row
  }), cutMs = Math.max(params.animationDuration, durationMs), planOf = (datum) => ({
    delay: 0,
    duration: cutMs + HEATMAP_HOVER_TRANSITION_MS,
    easing: cellEnterCurve(easing, delayOf(datum), durationMs, cutMs)
  });
  return (context) => {
    if (context.phase === "exit")
      return {
        transition: { duration: HEATMAP_LOADING_CONCEAL_MS, easing: "ease-in-out", type: "tween" }
      };
    let { datum } = context;
    if (context.phase === "update")
      return datum === void 0 ? !1 : resumeEnter(planOf(datum), clock.at, clock.now());
    if (datum === void 0)
      return;
    return clock.at ??= clock.origin() ?? clock.now(), resumeEnter(planOf(datum), clock.at, clock.now());
  };
};

// effect-ui/chart-core/heatmap/hover-style.ts
var isReadonlyNumberArray = (value) => Array.isArray(value), resolveHeatmapRowOpacity = (row, rowOpacity = 1) => {
  if (isReadonlyNumberArray(rowOpacity))
    return rowOpacity[row] ?? 1;
  return rowOpacity;
};

// effect-ui/chart-core/cartesian/tooltip-placement.ts
var bklitTooltipPlacement = function() {
  return {
    id: "bklit-native-tooltip-placement",
    create: ({ element }) => {
      let size, observer = new ResizeObserver((entries) => {
        let box = entries.at(-1)?.borderBoxSize[0];
        if (box !== void 0 && box.inlineSize > 0 && box.blockSize > 0)
          size = { width: Math.round(box.inlineSize), height: Math.round(box.blockSize) };
      });
      observer.observe(element), element.classList.add("bottom-auto", "m-0", "absolute", "right-auto", "z-[1]", "left-[var(--bkm-tooltip-left)]", "top-[var(--bkm-tooltip-top)]", "w-max");
      let showFlip = null, anchorX = NaN, anchorY = NaN, place = (x, y, measured, offset, scene) => {
        let flipped = x + measured.width + offset > scene.width, left = `${flipped ? x - offset - measured.width : x + offset}px`, top = `${y}px`;
        if (element.style.getPropertyValue("--bkm-tooltip-left") !== left)
          element.style.setProperty("--bkm-tooltip-left", left);
        if (element.style.getPropertyValue("--bkm-tooltip-top") !== top)
          element.style.setProperty("--bkm-tooltip-top", top);
        return flipped;
      };
      return {
        destroy: () => observer.disconnect(),
        hide: () => {
          showFlip = null, element.removeAttribute("data-bkm-settle");
        },
        update: () => {},
        position: ({ anchor, offset = 16, scene }) => {
          let measured = size ??= { width: element.offsetWidth, height: element.offsetHeight }, same = anchor.x === anchorX && anchor.y === anchorY;
          if (anchorX = anchor.x, anchorY = anchor.y, showFlip === null)
            element.removeAttribute("data-bkm-settle"), showFlip = place(anchor.x, anchor.y, { width: 180, height: 80 }, offset, scene), getComputedStyle(element).getPropertyValue("left"), element.setAttribute("data-bkm-settle", ""), place(anchor.x, anchor.y, measured, offset, scene);
          else if (same)
            place(anchor.x, anchor.y, measured, offset, scene);
          else
            element.removeAttribute("data-bkm-settle"), showFlip = place(anchor.x, anchor.y, measured, offset, scene);
          let side = showFlip ? "left" : "right";
          if (element.dataset.placement !== side)
            element.dataset.placement = side;
          return !0;
        }
      };
    }
  };
};

// effect-ui/chart-core/heatmap/marks.ts
import { decorative } from "@tanstack/charts/mark/decorative";
import { cell, rect } from "@tanstack/charts/rect";
import { link } from "@tanstack/charts/link";
import { text } from "@tanstack/charts/text";

// effect-ui/chart-core/heatmap/format.ts
var formatHeatmapOrdinalDay = (day) => {
  if (day >= 11 && day <= 13)
    return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}, heatmapTooltipMonthFmt = /* @__PURE__ */ new Intl.DateTimeFormat("en-US", { month: "long" }), heatmapTooltipWeekdayFmt = /* @__PURE__ */ new Intl.DateTimeFormat("en-US", {
  weekday: "long"
}), heatmapMonthShortFmt = /* @__PURE__ */ new Intl.DateTimeFormat("en-US", { month: "short" }), formatHeatmapMonthShort = (date) => heatmapMonthShortFmt.format(date), formatHeatmapTooltipDate = (date) => {
  let month = heatmapTooltipMonthFmt.format(date), day = formatHeatmapOrdinalDay(date.getDate());
  return `${month} ${day} ${date.getFullYear()}`;
}, formatHeatmapTooltipWeekday = (date) => heatmapTooltipWeekdayFmt.format(date), formatHeatmapContributionLabel = (count, _secondaryDate) => `${count} ${count === 1 ? "contribution" : "contributions"}`;

// effect-ui/chart-core/heatmap/marks.ts
var LOADING_BASE_OPACITY = 0.2, SHIMMER_SEED_SALT = 73133, FALLBACK_LEVEL = 0, QUARTER_LABEL_RISE_PX = 8, columnStartX = (column, cellSize, layout) => {
  let gutters = 0;
  if (layout && layout.spacing > 0) {
    for (let at of layout.atColumns)
      if (at <= column)
        gutters += 1;
  }
  return column * cellSize + gutters * (layout?.spacing ?? 0);
}, buildCellData = ({
  columns,
  dayLabels,
  displayRange,
  cellSize,
  layout
}) => {
  let data = [];
  for (let [column, col] of columns.entries()) {
    let x0 = columnStartX(column, cellSize, layout);
    for (let [row, bin] of col.bins.entries())
      if (bin.observed !== !1 && (displayRange === void 0 || !isHeatmapGhostBin(bin, displayRange)))
        data.push({
          colKey: String(column),
          column,
          count: bin.count,
          date: bin.date,
          level: getHeatmapContributionLevel(bin.count),
          row,
          rowKey: dayLabels[row] ?? String(row),
          x0,
          x1: x0 + cellSize
        });
  }
  return data;
}, patternRef = (id, prefix) => prefix === void 0 || prefix === "" ? id : `${prefix}-${id}`, levelFill = (level, styles, patternIdPrefix) => {
  let style = styles[level] ?? styles[FALLBACK_LEVEL];
  if (isHeatmapLevelPattern(style)) {
    let id = heatmapLevelPatternId(level);
    return `url(#${patternRef(id, patternIdPrefix)})`;
  }
  return style.color;
}, monthKey = (anchor) => `${anchor.getFullYear()}-${anchor.getMonth()}`, monthTicks = (columns) => {
  let values = [], labels = /* @__PURE__ */ new Map, lastKey = "";
  for (let [index, column] of columns.entries()) {
    let anchor = getHeatmapColumnMonthAnchor(column);
    if (anchor !== null && monthKey(anchor) !== lastKey)
      lastKey = monthKey(anchor), values.push(index), labels.set(index, formatHeatmapMonthShort(anchor));
  }
  return { labels, values };
}, createCellMaker = (linearX, baseInset, cornerRadius) => {
  let positions = linearX ? {
    x1: (datum) => datum.x0,
    x2: (datum) => datum.x1,
    y: (datum) => datum.rowKey
  } : {
    x: (datum) => datum.colKey,
    y: (datum) => datum.rowKey
  };
  return (data, options) => {
    let common = { inset: baseInset, radius: cornerRadius, ...options };
    return linearX ? rect(data, { ...common, ...positions }) : cell(data, { ...common, ...positions });
  };
}, shimmers = (datum, randomness, shimmer) => {
  let random = seededRandom(heatmapCellSeed(datum.column, datum.row) + SHIMMER_SEED_SALT);
  return shimmer && (randomness >= 1 || randomness > 0 && random() < randomness);
}, loadingMarks = ({
  cellData,
  levelStyles,
  patternIdPrefix,
  loadingCellRandomness,
  loadingShimmer
}, makeCells) => {
  let still = [], pulsing = [];
  for (let datum of cellData)
    (shimmers(datum, loadingCellRandomness, loadingShimmer) ? pulsing : still).push(datum);
  let marks = [];
  for (let [id, data, fillOpacity] of [
    ["heatmap-loading", still, LOADING_BASE_OPACITY],
    ["heatmap-loading-shimmer", pulsing, 1]
  ])
    if (data.length > 0)
      marks.push(makeCells(data, {
        fill: levelFill(0, levelStyles, patternIdPrefix),
        fillOpacity,
        id,
        key: (datum) => `load-${datum.column}-${datum.row}`,
        motion: !1
      }));
  return marks;
}, groupCells = (cellData, levelStyles, rowOpacity) => {
  let groups = /* @__PURE__ */ new Map;
  for (let datum of cellData) {
    let opacity = resolveHeatmapRowOpacity(datum.row, rowOpacity) * heatmapLevelCellFillOpacity(levelStyles[datum.level] ?? levelStyles[FALLBACK_LEVEL]), id = `heatmap-cells-l${datum.level}-o${opacity}`, entry = groups.get(id);
    if (entry === void 0)
      groups.set(id, { data: [datum], opacity });
    else
      entry.data.push(datum);
  }
  return groups;
}, readyMarks = ({
  cellData,
  levelStyles,
  rowOpacity,
  seedOnly,
  revealKey
}, makeCells, motionFor) => {
  let marks = [];
  for (let [groupId, { opacity, data }] of groupCells(cellData, levelStyles, rowOpacity)) {
    let seeded = seedOnly ? { fill: "transparent", key: () => "seed", motion: !1 } : null;
    marks.push(makeCells(seeded ? data.slice(0, 1) : data, {
      ...seeded ?? {
        color: (datum) => datum.level,
        key: (datum) => `${datum.column}-${datum.row}:${revealKey}`,
        motion: motionFor
      },
      fillOpacity: opacity,
      id: groupId
    }));
  }
  return marks;
}, separatorRules = ({ cellSize, separatorGradientId, separatorSpan }, layout, separator) => {
  let xs = layout.atColumns.map((at) => columnStartX(at, cellSize, layout) - layout.spacing / 2);
  return decorative(link(xs, {
    id: "heatmap-separators",
    stroke: separator.gradient === void 0 ? separator.stroke ?? "var(--bkm-border)" : `url(#${separatorGradientId})`,
    ...resolveHeatmapSeparatorStrokeDasharray(separator.strokeStyle ?? "solid", separator.strokeDasharray) === void 0 ? {} : {
      strokeDasharray: resolveHeatmapSeparatorStrokeDasharray(separator.strokeStyle ?? "solid", separator.strokeDasharray) ?? ""
    },
    ...separator.gradient === void 0 ? { strokeOpacity: separator.strokeOpacity ?? 1 } : {},
    strokeWidth: separator.strokeWidth ?? 1,
    x1: (value) => value,
    x2: (value) => value,
    y1: () => separatorSpan.y1,
    y2: () => separatorSpan.y2,
    yScale: "sepY"
  }));
}, separatorLabels = ({ cellSize, dayLabels }, layout, separator, linearX) => {
  let labelFormat = separator.labelFormat ?? ((quarter) => `Q${quarter}`), first = dayLabels[0] ?? "", labelRows = layout.groups.map((group) => ({
    text: labelFormat(group.quarter, group.startDate),
    x: linearX ? columnStartX(group.startColumnIndex, cellSize, layout) : String(group.startColumnIndex)
  })), options = {
    anchor: "start",
    dy: -(cellSize / 2) - QUARTER_LABEL_RISE_PX + (separator.labelOffset ?? 0),
    fill: "var(--chart-label)",
    fontSize: 12,
    id: "heatmap-separator-labels",
    text: (row) => row.text,
    x: (row) => row.x,
    y: () => first
  };
  return decorative(text(labelRows, options));
}, separatorMarks = (params, linearX) => {
  let { layout, separator, dayLabels } = params, marks = [];
  if (layout === null)
    return marks;
  if (linearX && layout.atColumns.length > 0 && separator !== null)
    marks.push(separatorRules(params, layout, separator));
  if (separator?.showLabels === !0 && layout.groups.length > 0 && dayLabels.length > 0)
    marks.push(separatorLabels(params, layout, separator, linearX));
  return marks;
};

// effect-ui/chart-core/heatmap/definition.ts
var LEVELS = [0, 1, 2, 3, 4], TOOLTIP_OFFSET = 16, HEATMAP_HOLD_MOTION = {
  type: "tween",
  duration: 120,
  easing: "linear"
}, buildHeatmapDefinition = (params) => {
  let {
    status,
    columns,
    dayLabels,
    cellSize,
    gap,
    margin,
    innerWidth,
    layout,
    levelStyles,
    patternIdPrefix,
    cornerRadius,
    rowOpacity,
    yAxis,
    tooltipEnabled,
    tooltipInstant,
    tooltipHideDelay,
    tooltipClassName,
    animateCells,
    animationDuration,
    enterTransition,
    enterStaggerScale,
    revealEpoch,
    enterClock,
    showXAxis,
    showYAxis,
    getScene
  } = params, linearX = layout !== null && layout.spacing > 0, baseInset = gap / 2, loading = status === "loading", xScale = linearX ? scaleLinear().domain([0, innerWidth]) : scaleBand().domain(columns.map((_c, index) => String(index))).padding(0), yScale = scaleBand().domain([...dayLabels]).padding(0), motionFor = createHeatmapCellMotion({
    animate: animateCells,
    animationDuration,
    clock: enterClock,
    enterStaggerScale,
    enterTransition,
    revealEpoch
  }), makeCells = createCellMaker(linearX, baseInset, cornerRadius), tooltipAnchor = (points) => {
    let point = points.at(0);
    return point === void 0 ? null : { x: point.x + baseInset, y: point.y + baseInset };
  }, marks = loading ? loadingMarks(params, makeCells) : readyMarks(params, makeCells, motionFor), decorativeMarks = loading ? [] : separatorMarks(params, linearX), { values: monthValues, labels: monthLabels } = monthTicks(columns), xTickValues = linearX ? monthValues.map((index) => columnStartX(index, cellSize, layout)) : monthValues.map(String), xLabelByTick = /* @__PURE__ */ new Map;
  for (let [position, index] of monthValues.entries())
    xLabelByTick.set(xTickValues[position] ?? "", monthLabels.get(index) ?? "");
  let yTickValues = dayLabels.filter((_label, row) => shouldShowHeatmapYAxisTick(row, yAxis.tickFilter)), yOpacity = yAxis.rowOpacity ?? rowOpacity, xHidden = !showXAxis, yHidden = !showYAxis, axisOff = { axis: !1, guide: !1 };
  return defineChart({
    color: {
      domain: [...LEVELS],
      range: LEVELS.map((level) => levelFill(level, levelStyles, patternIdPrefix))
    },
    focus: createHeatmapFocus(getScene),
    focusRing: !1,
    margin: {
      bottom: margin.bottom,
      left: margin.left - baseInset,
      right: margin.right + baseInset,
      top: margin.top + baseInset
    },
    marks: [...marks, ...decorativeMarks],
    scales: {
      sepY: {
        axis: !1,
        channel: "y",
        guide: !1,
        scale: scaleLinear().domain([dayLabels.length * cellSize, 0])
      },
      x: xHidden ? { ...axisOff, scale: xScale } : {
        axis: {
          line: !1,
          tickLabels: {
            anchor: "start",
            dx: ({ bandwidth }) => (linearX ? 0 : -bandwidth / 2) + baseInset,
            dy: -2.4,
            fontSize: 12,
            opacity: 1,
            thin: { minGap: 8, priority: "ends" }
          },
          ticks: {
            format: (value) => xLabelByTick.get(value) ?? "",
            padding: 4 + baseInset,
            size: 0,
            values: xTickValues
          }
        },
        guide: !1,
        scale: xScale,
        side: "top"
      },
      y: yHidden ? { ...axisOff, scale: yScale } : {
        axis: {
          line: !1,
          tickLabels: {
            dy: -1.2,
            fontSize: 12,
            opacity: yOpacity === void 0 ? 1 : ({ value, index }) => {
              let row = dayLabels.indexOf(value);
              return resolveHeatmapRowOpacity(row === -1 ? index : row, yOpacity);
            },
            thin: !1
          },
          ticks: {
            format: (value) => formatHeatmapYAxisLabel(value, yAxis.labelFormat),
            padding: 7,
            size: 0,
            values: yTickValues
          }
        },
        guide: !1,
        scale: yScale,
        side: "left"
      }
    },
    svgAnimation: !1,
    tooltip: tooltipEnabled && !loading ? {
      className: String.raw`bkm-heatmap-tooltip bottom-auto m-0 absolute right-auto w-max z-[1] left-[var(--bkm-tooltip-left)] top-[var(--bkm-tooltip-top)]${tooltipInstant ? String.raw` bkm-heatmap-tooltip--instant` : ""} ${tooltipClassName}`.trim(),
      motion: { ...HEATMAP_HOLD_MOTION, duration: tooltipHideDelay },
      anchor: tooltipAnchor,
      offset: TOOLTIP_OFFSET,
      portal: bklitTooltipPlacement(),
      sticky: !1,
      use: liveTooltip(`${patternIdPrefix}-tooltip`, {
        holdMs: tooltipHideDelay,
        notifyBody: !1,
        placement: "heatmap",
        bottomInset: baseInset
      })
    } : !1
  });
};

// effect-ui/chart-core/heatmap/build.ts
function heatmapPlan(props, width, currentDate) {
  let children = props.children ?? [], cells = children.find((c) => c.kind === "heatmapCells")?.props, yAxis = children.find((c) => c.kind === "heatmapYAxis")?.props, tooltip = children.find((c) => c.kind === "heatmapTooltip")?.props, separator = children.find((c) => c.kind === "heatmapSeparator")?.props, margin = { ...DEFAULT_MARGIN, ...props.margin }, columns = rotateHeatmapColumnBins(filterHeatmapColumns(props.data.map((column) => ({ ...column, bins: [...column.bins] })), props.xDomain), props.weekStartDay ?? 0), layout = resolveHeatmapSeparatorLayout(normalizeHeatmapSeparatorConfig(props.columnSeparators ?? (separator === void 0 ? void 0 : {
    ...separator.spacing === void 0 ? {} : { spacing: separator.spacing },
    ...separator.every === void 0 ? {} : { every: separator.every },
    ...separator.groupBy === void 0 ? {} : { groupBy: separator.groupBy }
  })), columns, currentDate), gutter = layout === null ? 0 : layout.atColumns.length * layout.spacing, cellSize = (props.binSize ?? 0) > 0 ? props.binSize ?? 0 : Math.max(0, (width - margin.left - margin.right - gutter) / Math.max(columns.length, 1)), rowCount = columns[0]?.bins.length ?? 7, innerWidth = columns.length * cellSize + gutter, innerHeight = rowCount * cellSize, chartWidth = (props.binSize ?? 0) > 0 && (props.layout ?? "fluid") === "fluid" ? margin.left + innerWidth + margin.right : width, chartHeight = margin.top + innerHeight + margin.bottom, dayLabels = getHeatmapDayLabels(props.weekStartDay ?? 0), data = buildCellData({
    columns,
    dayLabels,
    displayRange: cells?.hideGhostCells ?? !0 ? resolveHeatmapDisplayRange(columns, currentDate) : void 0,
    cellSize,
    layout
  }), levelStyles = resolveHeatmapLevelStyles(props.levelColors, props.levelStyles);
  return {
    cells,
    yAxis,
    tooltip,
    separator,
    margin,
    columns,
    layout,
    cellSize,
    innerWidth,
    innerHeight,
    chartWidth,
    chartHeight,
    dayLabels,
    data,
    levelStyles,
    rowCount,
    hasXAxis: children.some((c) => c.kind === "heatmapXAxis"),
    hasYAxis: yAxis !== void 0
  };
}
function heatmapDefinition(props, width, id, clock, getScene, currentDate, entered = !0) {
  let p = heatmapPlan(props, width, currentDate), epoch = 0;
  for (let char of props.revealSignature ?? "")
    epoch = (epoch * 31 + (char.codePointAt(0) ?? 0)) % 1000003;
  let span = getHeatmapSeparatorLineY({
    innerHeight: p.innerHeight,
    marginTop: p.margin.top,
    paddingY: p.separator?.paddingY ?? 0,
    ...p.separator?.startOffset === void 0 ? {} : { startOffset: p.separator.startOffset }
  });
  return buildHeatmapDefinition({
    getScene,
    status: props.status ?? "ready",
    columns: p.cells === void 0 ? [] : p.columns,
    dayLabels: p.dayLabels,
    cellData: p.cells === void 0 ? [] : p.data,
    cellSize: p.cellSize,
    gap: props.gap ?? 2,
    margin: p.margin,
    innerWidth: p.innerWidth,
    layout: p.layout,
    separator: p.separator ?? null,
    levelStyles: p.levelStyles,
    patternIdPrefix: id,
    cornerRadius: p.cells?.cornerRadius ?? 2,
    rowOpacity: p.cells?.rowOpacity,
    yAxis: {
      tickFilter: p.yAxis?.tickFilter ?? "odd",
      labelFormat: p.yAxis?.labelFormat ?? "full",
      rowOpacity: p.yAxis?.rowOpacity
    },
    tooltipEnabled: p.tooltip !== void 0 && (p.cells?.interactive ?? !0),
    tooltipInstant: p.tooltip?.instant ?? !1,
    tooltipHideDelay: p.tooltip?.hideDelay ?? 120,
    tooltipClassName: p.tooltip?.className ?? "",
    animateCells: (props.animate ?? !0) && (props.animationDuration ?? 1600) > 0,
    animationDuration: props.animationDuration ?? 1600,
    enterTransition: props.enterTransition,
    enterStaggerScale: props.enterStaggerScale ?? 1,
    revealEpoch: epoch,
    revealKey: props.revealSignature ?? "",
    enterClock: clock,
    seedOnly: (props.animate ?? !0) && (props.animationDuration ?? 1600) > 0 && !entered && (props.status ?? "ready") === "ready",
    interactive: p.cells?.interactive ?? !0,
    loadingCellRandomness: props.loadingCellRandomness ?? 1,
    loadingShimmer: (props.animate ?? !0) && (props.showLoadingCells ?? !0),
    separatorGradientId: `${id}-separator`,
    separatorSpan: span,
    showXAxis: p.hasXAxis,
    showYAxis: p.hasYAxis
  });
}

// effect-ui/chart-core/cartesian/style.ts
var chartStyleEntries = function(style) {
  let entries = [];
  for (let [name, value] of Object.entries(style ?? {})) {
    if (value === void 0)
      continue;
    let custom = name.startsWith("--"), property = custom ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/^ms-/, "-ms-"), base = name.replace(/^(Webkit|Moz|ms|O)([A-Z])/, (_match, _prefix, letter) => letter.toLowerCase());
    entries.push([
      property,
      typeof value === "number" && value !== 0 && !custom && !unitless.has(base) ? `${value}px` : String(value)
    ]);
  }
  return entries;
}, applyChartStyle = function(element, style) {
  for (let [property, value] of chartStyleEntries(style))
    element.style.setProperty(property, value);
}, replaceChartStyle = function(element, previous, next) {
  let retained = new Set(chartStyleEntries(next).map(([name]) => name));
  for (let [name] of chartStyleEntries(previous))
    if (!retained.has(name))
      element.style.removeProperty(name);
  applyChartStyle(element, next);
};
var unitless = /* @__PURE__ */ new Set([
  "animationIterationCount",
  "aspectRatio",
  "borderImageOutset",
  "borderImageSlice",
  "borderImageWidth",
  "boxFlex",
  "boxFlexGroup",
  "boxOrdinalGroup",
  "columnCount",
  "columns",
  "fillOpacity",
  "floodOpacity",
  "flex",
  "flexGrow",
  "flexPositive",
  "flexShrink",
  "flexNegative",
  "flexOrder",
  "fontWeight",
  "gridArea",
  "gridRow",
  "gridRowEnd",
  "gridRowSpan",
  "gridRowStart",
  "gridColumn",
  "gridColumnEnd",
  "gridColumnSpan",
  "gridColumnStart",
  "lineClamp",
  "lineHeight",
  "opacity",
  "order",
  "orphans",
  "scale",
  "stopOpacity",
  "strokeDasharray",
  "strokeDashoffset",
  "strokeMiterlimit",
  "strokeOpacity",
  "strokeWidth",
  "tabSize",
  "widows",
  "zIndex",
  "zoom"
]);
var bklitSurfaceStyle = {
  "--ts-chart-tooltip-background": "var(--chart-tooltip-background)",
  "--ts-chart-tooltip-color": "var(--chart-tooltip-foreground)",
  "--ts-chart-tooltip-border": "0",
  "--ts-chart-tooltip-border-radius": "var(--radius-lg, 0.5rem)",
  "--ts-chart-tooltip-padding": "0",
  "--ts-chart-tooltip-max-width": "none",
  "--ts-chart-tooltip-shadow": "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  "--ts-chart-tooltip-font": "400 0.875rem/1.25rem var(--font-sans, ui-sans-serif, system-ui, sans-serif)",
  "--ts-chart-focus-fill": "var(--chart-background)",
  "--ts-chart-crosshair-label-halo": "transparent"
}, chartStyleProperties = (style) => Object.fromEntries(chartStyleEntries(style));

// effect-ui/chart-core/heatmap/tooltip-content.ts
var heatmapTooltipContent = (body) => {
  let previousProps, lines = [];
  return (datum, props) => {
    if (props !== previousProps) {
      let panel = document.createElement("div");
      panel.className = `bkm-tooltip-panel ${props.className ?? ""}`;
      let content = document.createElement("div");
      content.className = "bkm-tooltip-content", lines = [
        "ts-bkm-heatmap-tooltip-date",
        "ts-bkm-heatmap-tooltip-weekday",
        "ts-bkm-heatmap-tooltip-divider",
        "ts-bkm-heatmap-tooltip-value"
      ].map((className) => {
        let line = document.createElement("div");
        line.className = className;
        let text = document.createTextNode("");
        return line.append(text), content.append(line), text;
      }), panel.append(content), applyChartStyle(panel, { backgroundColor: props.backgroundColor, ...props.panelStyle }), body.replaceChildren(panel), previousProps = props;
    }
    let values = [
      formatHeatmapTooltipDate(datum.date),
      formatHeatmapTooltipWeekday(datum.date),
      "",
      (props.formatLabel ?? formatHeatmapContributionLabel)(datum.count, datum.date)
    ];
    lines.forEach((line, index) => {
      let value = values[index] ?? "";
      if (line.data !== value)
        line.data = value;
    });
  };
};

// effect-ui/chart-core/kit/pattern/pattern-geometry.ts
var DEFAULT_PATTERN_SCALE = 1;

// effect-ui/chart-core/kit/pattern/pattern-preset-helpers.ts
var patternPresetTileSize = (preset, scale = DEFAULT_PATTERN_SCALE) => {
  let base = { height: 6, strokeWidth: 1, width: 6 };
  if (preset === "dots")
    base = { height: 10, strokeWidth: 0, width: 10 };
  else if (preset === "cross")
    base = { height: 8, strokeWidth: 1, width: 8 };
  else if (preset === "circles")
    base = { height: 6, strokeWidth: 1, width: 6 };
  return {
    height: base.height * scale,
    strokeWidth: base.strokeWidth * scale,
    width: base.width * scale
  };
};

// effect-ui/chart-core/heatmap/resources-runtime.ts
var heatmapResources = function(styles, id, x, y, separator, innerHeight = 0) {
  let nodes = styles.flatMap((style, level) => {
    if (!isHeatmapLevelPattern(style) || style.pattern === void 0)
      return [];
    let options = heatmapLevelPatternRenderOptions(style), preset = style.pattern, tile = patternPresetTileSize(preset, options.scale), scale = options.scale ?? 1, scoped = `${id}-${heatmapLevelPatternId(level)}`, shapes = [];
    if (options.tileBackground)
      shapes.push(node("rect", { width: tile.width, height: tile.height, fill: options.tileBackground }));
    let color = options.color ?? "var(--chart-1)";
    if (preset === "dots" || preset === "circles") {
      let filled = preset === "dots" && options.dotFill !== !1, customFill = options.fill !== void 0 && options.fill !== "", attributes = {
        r: options.radius ?? (preset === "dots" ? Math.max(0.5, 1.5 * scale) : 2 * scale),
        ...filled || customFill ? { fill: customFill ? options.fill ?? color : color } : {},
        ...filled && customFill ? {} : { stroke: color },
        "stroke-width": preset === "dots" ? filled && !customFill ? options.strokeWidth ?? 0 : options.strokeWidth ?? 1 : options.strokeWidth ?? tile.strokeWidth
      };
      if (shapes.push(node("circle", {
        class: "visx-pattern-circle",
        cx: tile.width / 2,
        cy: tile.height / 2,
        ...attributes
      })), options.complement)
        for (let [cx, cy] of [
          [0, 0],
          [0, tile.height],
          [tile.width, 0],
          [tile.width, tile.height]
        ])
          shapes.push(node("circle", {
            class: "visx-pattern-circle visx-pattern-circle-complement",
            cx: cx ?? 0,
            cy: cy ?? 0,
            ...attributes
          }));
    } else
      for (let orientation of preset === "cross" ? ["diagonal", "diagonalRightToLeft"] : [preset === "accent" ? "diagonal" : preset])
        shapes.push(node("path", {
          class: "visx-pattern-line",
          d: path(orientation, tile.height),
          stroke: preset === "accent" ? "#e879f9" : color,
          "stroke-width": options.strokeWidth ?? tile.strokeWidth,
          "stroke-linecap": "square",
          "shape-rendering": "auto"
        }));
    return [
      node("pattern", {
        id: `${scoped}-base`,
        width: tile.width,
        height: tile.height,
        patternUnits: "userSpaceOnUse"
      }, shapes),
      node("pattern", {
        id: scoped,
        href: `#${scoped}-base`,
        "xlink:href": `#${scoped}-base`,
        patternTransform: `translate(${x} ${y})`
      })
    ];
  });
  if (separator?.gradient !== void 0) {
    let span = getHeatmapSeparatorLineY({
      innerHeight,
      marginTop: y,
      ...separator.startOffset === void 0 ? {} : { startOffset: separator.startOffset },
      ...separator.paddingY === void 0 ? {} : { paddingY: separator.paddingY }
    });
    nodes.push(node("linearGradient", {
      id: `${id}-separator`,
      gradientUnits: "userSpaceOnUse",
      x1: 0,
      x2: 0,
      y1: y + span.y1,
      y2: y + span.y2
    }, buildHeatmapSeparatorGradientStops(separator.gradient, separator.strokeOpacity).map((stop) => node("stop", {
      offset: stop.offset,
      "stop-color": stop.color,
      "stop-opacity": stop.opacity
    }))));
  }
  return nodes;
}, resourceElement = function resourceElement(resource) {
  let element = document.createElementNS("http://www.w3.org/2000/svg", resource.tag);
  for (let [name, value] of Object.entries(resource.attributes))
    if (name === "xlink:href")
      element.setAttributeNS("http://www.w3.org/1999/xlink", name, String(value));
    else
      element.setAttribute(name, String(value));
  return element.append(...resource.children.map(resourceElement)), element;
}, node = (tag, attributes, children = []) => ({ tag, attributes, children }), path = (kind, height) => kind === "horizontal" ? `M 0,${height / 2} l ${height},0` : kind === "vertical" ? `M ${height / 2}, 0 l 0, ${height}` : kind === "diagonalRightToLeft" ? `M 0,0 l ${height},${height}
      M ${-height / 4},${0.75 * height} l ${height / 2},${height / 2}
      M ${0.75 * height},${-height / 4} l ${height / 2},${height / 2}` : `M 0,${height} l ${height},${-height} M ${-height / 4},${height / 4} l ${height / 2},${-height / 2}
            M ${0.75 * height},${1.25 * height} l ${height / 2},${-height / 2}`;

// effect-ui/chart-core/kit/interaction/keyboard-hold.ts
function createKeyboardHold(el, getInteraction) {
  let held = null, current = null, keyboardInput = !1, restoredByUs = !1, NAVIGATION_KEYS = /* @__PURE__ */ new Set([
    "ArrowRight",
    "ArrowLeft",
    "ArrowUp",
    "ArrowDown",
    "Home",
    "End"
  ]), samePoint = (a, b) => a === b || a !== null && b !== null && a.key === b.key && a.markId === b.markId && a.datumIndex === b.datumIndex, onFocus = (point) => {
    if (current = point, point !== null && keyboardInput)
      held = point, restoredByUs = !1;
  }, pointerTook = !1, pointer = null, keyboardOwns = !1, handedToPointer = !1, restore = () => {
    let point = held;
    if (point === null || samePoint(current, point) && !pointerTook)
      return;
    pointerTook = !1, restoredByUs = !0, getInteraction()?.setControlledFocus(point, { source: "programmatic" });
  }, key = (event) => {
    keyboardInput = NAVIGATION_KEYS.has(event.key), keyboardOwns ||= keyboardInput;
  }, move = (event) => {
    if (keyboardInput = !1, event.pointerType === "touch")
      return;
    pointer = { x: event.clientX, y: event.clientY }, handedToPointer = !1;
    let interaction = getInteraction();
    if (held === null && !keyboardOwns)
      return;
    let resolved = interaction ? interaction.resolvePointer(event.clientX, event.clientY) : null;
    if (resolved !== null)
      keyboardOwns = !1;
    if (held === null)
      return;
    if (interaction && resolved === null) {
      event.stopPropagation(), restore();
      return;
    }
    pointerTook = !0;
  }, down = (event) => {
    if (keyboardInput = !1, event.pointerType !== "touch")
      held = null, restoredByUs = !1, pointerTook = !1;
  }, leave = (event) => {
    let { target } = event;
    if (target === el && !(("pointerType" in event) && event.pointerType === "touch")) {
      if (pointer = null, handedToPointer)
        handedToPointer = !1, getInteraction()?.setControlledFocus(null, { source: "pointer" });
    }
    if (held === null || "pointerType" in event && event.pointerType === "touch" || !(target instanceof Element))
      return;
    if (target === el || target.classList.contains("ts-chart-surface"))
      restore();
  }, enter = (event) => {
    if (event.pointerType !== "touch")
      pointer = { x: event.clientX, y: event.clientY };
  }, blur = (event) => {
    if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget))
      return;
    let wasHeld = held !== null;
    if (held = null, keyboardInput = !1, restoredByUs)
      restoredByUs = !1, getInteraction()?.setControlledFocus(null, { source: "pointer" });
    if (!(keyboardOwns || wasHeld) || pointer === null)
      return;
    keyboardOwns = !1;
    let interaction = getInteraction(), resolved = interaction?.resolvePointer(pointer.x, pointer.y) ?? null;
    if (interaction && resolved !== null)
      handedToPointer = !0, interaction.setControlledFocus(resolved, { source: "pointer" });
  };
  return el.addEventListener("keydown", key, !0), el.addEventListener("pointermove", move, !0), el.addEventListener("pointerdown", down, !0), el.addEventListener("pointerleave", leave, !0), el.addEventListener("pointerenter", enter), el.addEventListener("mouseleave", leave, !0), el.addEventListener("focusout", blur), {
    onFocus,
    destroy: () => {
      el.removeEventListener("keydown", key, !0), el.removeEventListener("pointermove", move, !0), el.removeEventListener("pointerdown", down, !0), el.removeEventListener("pointerleave", leave, !0), el.removeEventListener("pointerenter", enter), el.removeEventListener("mouseleave", leave, !0), el.removeEventListener("focusout", blur);
    },
    isHeld: () => held !== null,
    markKeyboard: () => {
      keyboardInput = !0;
    },
    setKeyboardFocus: (point) => {
      held = point, current = point, restoredByUs = !0, getInteraction()?.setControlledFocus(point, { source: "programmatic" });
    }
  };
}

// effect-ui/chart-core/kit/interaction/tap-focus.ts
var mountTapFocus = function(el, getInteraction, mode = "tap") {
  let down = /* @__PURE__ */ new Map, tapOk = !1, inside = (event) => event.target instanceof Node && el.contains(event.target), focusAt = (x, y) => {
    let interaction = getInteraction();
    interaction?.setControlledFocus(interaction.resolvePointer(x, y), { source: "pointer" });
  }, clear = () => getInteraction()?.setControlledFocus(null, { source: "pointer" }), onDown = (event) => {
    if (event.pointerType !== "touch")
      return;
    let within = inside(event);
    if (within)
      event.stopPropagation(), event.preventDefault();
    if (tapOk = down.size === 0, down.set(event.pointerId, { x: event.clientX, y: event.clientY }), mode === "press" && within)
      focusAt(event.clientX, event.clientY);
  }, onMove = (event) => {
    if (event.pointerType !== "touch")
      return;
    if (inside(event))
      event.stopPropagation();
    let origin = down.get(event.pointerId);
    if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 10) {
      if (tapOk = !1, mode === "press")
        clear();
    }
  }, onUp = (event) => {
    if (event.pointerType !== "touch" || !down.has(event.pointerId))
      return;
    let within = inside(event);
    if (within)
      event.stopPropagation();
    let wasTap = tapOk && down.size === 1;
    if (down.delete(event.pointerId), tapOk = !1, mode === "press")
      clear();
    else if (wasTap)
      if (within)
        focusAt(event.clientX, event.clientY);
      else
        clear();
  }, onCancel = (event) => {
    if (event.pointerType === "touch" && down.delete(event.pointerId)) {
      if (tapOk = !1, mode === "press")
        clear();
    }
  }, swallowClick = (event) => {
    if (mode === "tap" && event instanceof PointerEvent && event.pointerType === "touch")
      event.stopPropagation();
  }, mouseDown = (event) => {
    event.preventDefault();
  };
  return window.addEventListener("pointerdown", onDown, !0), window.addEventListener("pointermove", onMove, !0), window.addEventListener("pointerup", onUp, !0), window.addEventListener("pointercancel", onCancel, !0), el.addEventListener("click", swallowClick, !0), el.addEventListener("mousedown", mouseDown, !0), () => {
    window.removeEventListener("pointerdown", onDown, !0), window.removeEventListener("pointermove", onMove, !0), window.removeEventListener("pointerup", onUp, !0), window.removeEventListener("pointercancel", onCancel, !0), el.removeEventListener("click", swallowClick, !0), el.removeEventListener("mousedown", mouseDown, !0);
  };
};

// effect-ui/chart-core/kit/renderer-dom.ts
var attr = (op, key) => `[data-ts-key${op}="${key}"]`, keyIs = (key) => attr("", key), keyStarts = (prefix) => attr("^", prefix), keyEnds = (suffix) => attr("$", suffix), keyHas = (part) => attr("*", part), CLS = {
  marks: ".ts-chart__marks",
  area: ".ts-chart__area",
  dot: ".ts-chart__dot",
  focusLayer: ".ts-chart__focus-layer",
  guideLayer: ".ts-chart__focus-guide-layer",
  crosshair: ".ts-chart__crosshair",
  crosshairPlot: ".ts-chart__crosshair-plot",
  crosshairMarker: ".ts-chart__crosshair-marker",
  crosshairLabelX: ".ts-chart__crosshair-label--x"
}, NOT_MOTION = ":not([data-ts-motion-role])", isMotionNode = (el) => el.hasAttribute("data-ts-motion-role"), FOCUS_LAYERS = `${CLS.focusLayer},${CLS.guideLayer}`;

// effect-ui/chart-core/heatmap/host.ts
var renderer = motion({ initial: "always", respectReducedMotion: !0 });

class HeatmapHost {
  #props;
  #data;
  #level;
  #entered;
  #observeEntered;
  #observeReplay;
  #entryFrame = 0;
  #focus;
  #plan;
  #activeCell = null;
  #scene = null;
  #chart;
  #interaction;
  #date;
  #root = document.createElement("div");
  #surface = document.createElement("div");
  #resources = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  #hoverStyle = document.createElement("style");
  #tooltip = document.createElement("div");
  #tooltipBody = document.createElement("div");
  #tooltipContent = heatmapTooltipContent(this.#tooltipBody);
  #label = document.createElement("div");
  #loadingLabel;
  #loadingText = "";
  #observer;
  #clock;
  #observe;
  #observeSize;
  #id;
  #hold;
  #releaseTap;
  #frame = 0;
  #hide = 0;
  #show = 0;
  #destroyed = !1;
  #width = 720;
  #origin = null;
  #enterClock = {
    at: null,
    origin: () => this.#origin,
    now: () => this.#clock()
  };
  constructor(element, props, id, data, focus, level, observe, clock, observeSize, currentDate, entered, observeEntered, observeReplay) {
    this.#entered = entered, this.#observeEntered = observeEntered, this.#observeReplay = observeReplay, this.#date = currentDate, this.#props = props, this.#data = data, this.#entered = entered, this.#focus = focus, this.#level = level, this.#observe = observe, this.#clock = clock, this.#observeSize = observeSize, this.#id = id, this.#root.dataset.bkmChart = "heatmap", this.#root.dataset.slot = "chart", this.#tooltip.id = `${id}-tooltip`, this.#root.dataset.hmId = id, this.#root.classList.add("relative"), this.#root.classList.add("w-full"), this.#surface.classList.add("relative", "[width:var(--bkm-hm-surface-width)]", "[height:var(--bkm-hm-surface-height)]", "[margin-bottom:var(--bkm-hm-surface-margin)]"), this.#root.classList.add("h-full"), this.#tooltip.hidden = !0, this.#tooltip.classList.add("absolute", "[left:var(--bkm-hm-tooltip-left)]", "[top:var(--bkm-hm-tooltip-top)]"), this.#tooltip.classList.add("pointer-events-none"), this.#tooltip.setAttribute("role", "status"), this.#tooltipBody.className = "ts-chart-tooltip__body min-w-[140px] overflow-hidden rounded-lg text-chart-tooltip-foreground shadow-lg bg-chart-tooltip-background backdrop-blur-md", this.#tooltipBody.setAttribute("inert", ""), this.#tooltip.append(this.#tooltipBody), this.#label.className = "ts-bkm-heatmap-loading-box absolute grid [place-items:center] pointer-events-none data-[hidden]:hidden [left:var(--bkm-hm-label-left)] [top:var(--bkm-hm-label-top)] [width:var(--bkm-hm-label-width)] [height:var(--bkm-hm-label-height)]", this.#resources.setAttribute("width", "0"), this.#resources.setAttribute("height", "0"), this.#resources.setAttribute("aria-hidden", "true"), this.#resources.classList.add("absolute"), this.#root.append(this.#resources, this.#hoverStyle, this.#surface, this.#tooltip, this.#label), element.append(this.#root), this.#hold = createKeyboardHold(this.#root, () => this.#interaction), this.#releaseTap = mountTapFocus(this.#root, () => this.#interaction, "press"), this.#root.addEventListener("keydown", this.#key, !0), this.#root.addEventListener("blur", this.#blur, !0), this.#observer = new ResizeObserver(() => {
      cancelAnimationFrame(this.#frame), this.#frame = requestAnimationFrame(() => {
        let width = this.#root.getBoundingClientRect().width;
        if (this.#chart === void 0 || Math.abs(width - this.#width) >= 0.5)
          this.#width = width, this.#paint();
      });
    }), this.#observer.observe(this.#root);
  }
  #leave = () => this.#interaction?.setControlledFocus(null);
  #blur = (event) => {
    if (!(event.relatedTarget instanceof Node) || !this.#root.contains(event.relatedTarget))
      this.#leave();
  };
  #key = (event) => {
    let plan = this.#plan;
    if (plan === void 0)
      return;
    if (!(plan.cells?.interactive ?? !0) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    let points = this.#scene?.points ?? [], current = points.find((point) => point.datum.column * plan.rowCount + point.datum.row === this.#focus);
    if (current === void 0)
      return;
    let target = gridTarget(points, current, event.key, plan.columns.length, plan.rowCount);
    if (target === void 0)
      return;
    event.preventDefault(), event.stopPropagation(), this.#interaction?.setControlledFocus(target, { source: "programmatic" });
  };
  #tooltipFor(point) {
    window.clearTimeout(this.#hide), window.clearTimeout(this.#show);
    let props = this.#props.children?.find((c) => c.kind === "heatmapTooltip")?.props;
    if (point === null || props === void 0) {
      this.#hide = window.setTimeout(() => {
        this.#tooltip.hidden = !0;
      }, props?.hideDelay ?? 120);
      return;
    }
    let paint = () => {
      this.#tooltipContent(point.datum, props), this.#tooltip.hidden = !1;
      let anchorX = point.x + (this.#props.gap ?? 2) / 2, anchorY = point.y + (this.#props.gap ?? 2) / 2, size = this.#tooltip.getBoundingClientRect(), p = this.#plan;
      if (p === void 0)
        return;
      let target = tooltipBoxTarget({ x: anchorX, y: anchorY, containerWidth: p.chartWidth, containerHeight: p.chartHeight }, size);
      this.#tooltip.style.setProperty("--bkm-hm-tooltip-left", `${target.left}px`), this.#tooltip.style.setProperty("--bkm-hm-tooltip-top", `${target.top}px`);
    };
    if (this.#tooltip.hidden && (props.showDelay ?? 0) > 0)
      this.#show = window.setTimeout(paint, props.showDelay);
    else
      paint();
  }
  #hover() {
    let p = this.#plan;
    if (p === void 0)
      return;
    let c = p.cells, point = this.#scene?.points.find((point) => point.datum.column * p.rowCount + point.datum.row === this.#focus), scope = `[data-hm-id="${this.#id}"]`, base = `${scope} rect${keyStarts("heatmap-cells-")}{--bkm-hm-hover-opacity:attr(opacity type(<number>),1);--bkm-hm-hover-transform:scale(1)}`, dim = `${scope}[data-hm-focused] rect${keyStarts("heatmap-cells-")}{--bkm-hm-hover-opacity:${c?.inactiveOpacity ?? 0.3};--bkm-hm-hover-transform:scale(${c?.inactiveScale ?? 1})}`, target = `${scope} rect${keyStarts("heatmap-cells-")}[data-hm-active]{--bkm-hm-hover-opacity:1;--bkm-hm-hover-transform:scale(${c?.activeScale ?? 1})}`, activeCell = point === void 0 ? null : this.#surface.querySelector(`rect${keyStarts("heatmap-cells-")}${keyHas(`:${point.datum.column}-${point.datum.row}:`)}`);
    if (activeCell !== this.#activeCell)
      this.#activeCell?.removeAttribute("data-hm-active"), activeCell?.setAttribute("data-hm-active", ""), this.#activeCell = activeCell;
    this.#root.toggleAttribute("data-hm-focused", point !== void 0);
    let legend = this.#level === null ? "" : `${scope} g${keyStarts("heatmap-cells-")}:not(${keyStarts(`heatmap-cells-l${this.#level}-`)}) rect{--bkm-hm-hover-opacity:${c?.inactiveOpacity ?? 0.3};--bkm-hm-hover-transform:scale(${c?.inactiveScale ?? 1})}${scope} g${keyStarts(`heatmap-cells-l${this.#level}-`)} rect{--bkm-hm-hover-transform:scale(${c?.activeScale ?? 1})}`, css = base + dim + target + (point === void 0 ? legend : "");
    if (this.#hoverStyle.textContent !== css)
      this.#hoverStyle.textContent = css;
    this.#tooltipFor(point ?? null);
  }
  #paint() {
    if (this.#destroyed)
      return;
    let props = { ...this.#props, data: this.#data }, p = heatmapPlan(props, this.#width, this.#date);
    if (this.#plan = p, this.#resources.replaceChildren(...heatmapResources(p.levelStyles, this.#id, p.margin.left, p.margin.top, p.separator, p.innerHeight).map(resourceElement)), this.#root.style.setProperty("--bkm-hm-load-max", String(props.loadingCellMaxOpacity ?? 0.85)), this.#observeSize(this.#width), this.#root.className = [
      "relative w-full h-full [opacity:var(--bkm-hm-root-opacity)] [aspect-ratio:var(--bkm-hm-root-aspect)]",
      props.className ?? ""
    ].filter(Boolean).join(" "), this.#root.classList.add("w-full"), this.#surface.style.setProperty("--bkm-hm-surface-width", `${p.chartWidth}px`), this.#surface.style.setProperty("--bkm-hm-surface-height", `${p.chartHeight + (props.gap ?? 2) / 2}px`), this.#surface.style.setProperty("--bkm-hm-surface-margin", `${-(props.gap ?? 2) / 2}px`), this.#root.style.setProperty("--bkm-hm-root-opacity", String(props.status === "loading" ? props.loadingOpacity ?? 1 : 1)), this.#root.style.setProperty("--bkm-hm-root-aspect", props.aspectRatio ?? ""), this.#label.hidden = props.status !== "loading" || (props.loadingLabel ?? "").trim().length === 0, this.#label.toggleAttribute("data-hidden", this.#label.hidden), (props.loadingLabel ?? "") !== this.#loadingText)
      this.#loadingText = props.loadingLabel ?? "", this.#loadingLabel = loadingLabel(this.#loadingText), this.#label.replaceChildren(this.#loadingLabel.element);
    if (this.#loadingLabel?.update(!this.#label.hidden, !1), Object.entries({
      "--bkm-hm-label-left": `${p.margin.left}px`,
      "--bkm-hm-label-top": `${p.margin.top}px`,
      "--bkm-hm-label-width": `${p.innerWidth}px`,
      "--bkm-hm-label-height": `${p.innerHeight}px`
    }).forEach(([name, value]) => this.#label.style.setProperty(name, value)), p.cells === void 0 || p.chartWidth < 10 || p.chartHeight < 10) {
      this.#chart?.destroy(), this.#chart = void 0;
      return;
    }
    let options = {
      idPrefix: this.#id,
      definition: heatmapDefinition(props, this.#width, this.#id, this.#enterClock, () => this.#scene, this.#date, this.#entered),
      width: p.chartWidth,
      height: p.chartHeight + (props.gap ?? 2) / 2,
      renderer,
      ariaLabel: props.ariaLabel ?? p.cells?.ariaLabel ?? "Heatmap chart",
      ...(props.ariaDescription ?? p.cells?.ariaDescription) === void 0 ? {} : { ariaDescription: props.ariaDescription ?? p.cells?.ariaDescription ?? "" },
      onFocusChange: (point) => {
        this.#hold.onFocus(point), this.#observe(point === null ? null : point.datum.column * p.rowCount + point.datum.row);
      },
      onRender: (ctx) => {
        this.#scene = ctx.scene, this.#interaction = ctx.interaction;
      }
    };
    if (this.#chart === void 0)
      this.#origin = this.#clock(), this.#chart = mountChartRenderer(this.#surface, options);
    else
      this.#chart.update(options);
    if (!this.#entered && this.#entryFrame === 0 && (props.status ?? "ready") === "ready")
      this.#entryFrame = requestAnimationFrame(() => {
        this.#entryFrame = 0, this.#observeEntered();
      });
    this.#hover();
  }
  configure(props) {
    if (props === this.#props)
      return;
    if ((props.revealSignature ?? "") !== (this.#props.revealSignature ?? ""))
      this.#enterClock.at = null, this.#origin = null;
    if (props.status === "loading" && this.#props.status !== "loading")
      this.#observeReplay(), this.#enterClock.at = null, this.#origin = null;
    this.#props = props, this.#paint();
  }
  update(data, focus, level, entered) {
    let changed = data !== this.#data || entered !== this.#entered;
    if (!changed && focus === this.#focus && level === this.#level)
      return;
    if (level !== null && level !== this.#level)
      this.#interaction?.setControlledFocus(null);
    if (this.#data = data, this.#entered = entered, this.#focus = focus, this.#level = level, changed)
      this.#paint();
    else
      this.#hover();
  }
  destroy() {
    if (this.#destroyed)
      return;
    this.#destroyed = !0, this.#observer.disconnect(), cancelAnimationFrame(this.#frame), cancelAnimationFrame(this.#entryFrame), window.clearTimeout(this.#show), window.clearTimeout(this.#hide), this.#root.removeEventListener("keydown", this.#key, !0), this.#root.removeEventListener("blur", this.#blur, !0), this.#hold.destroy(), this.#releaseTap(), this.#chart?.destroy(), this.#root.remove();
  }
}

// effect-ui/charts/heatmap-engine-entry.ts
function sourceProps(props) {
  let children = [
    { kind: "heatmapCells", props: props.cells ?? {} },
    ...props.xAxis ? [{ kind: "heatmapXAxis", props: {} }] : [],
    ...props.yAxis ? [{ kind: "heatmapYAxis", props: props.yAxis }] : [],
    ...props.separator ? [
      {
        kind: "heatmapSeparator",
        props: props.separator
      }
    ] : [],
    ...props.tooltip ? [
      {
        kind: "heatmapTooltip",
        props: {
          ...props.tooltip,
          formatLabel: (count, date) => props.data.flatMap((c) => c.bins).find((c) => c.date === date.getTime())?.tooltipLabel ?? `${count} contribution${count === 1 ? "" : "s"}`
        }
      }
    ] : []
  ], { xDomain, ...rest } = props;
  return {
    ...rest,
    data: props.data.map((c) => ({
      ...c,
      bins: c.bins.map((b) => ({ ...b, date: new Date(b.date) }))
    })),
    ...xDomain === void 0 ? {} : { xDomain: [new Date(xDomain[0]), new Date(xDomain[1])] },
    children
  };
}
function mountHeatmap(element, initial, observe) {
  let props = initial, source = sourceProps(initial), focus = null, entered = !1, host, sync = () => host?.update(source.data, focus, props.highlightedLevel ?? null, entered);
  return host = new HeatmapHost(element, source, `${props.id}-live`, source.data, focus, props.highlightedLevel ?? null, (index) => {
    focus = index, sync(), observe(index);
  }, () => performance.now(), () => {}, new Date(props.currentDate), entered, () => {
    entered = !0, sync();
  }, () => {
    entered = !1;
  }), {
    update(next) {
      if (next.id !== initial.id)
        throw TypeError("Heatmap chart id must remain stable");
      if (next.currentDate !== initial.currentDate)
        throw TypeError("Heatmap currentDate must remain stable for the chart lifetime");
      props = next, source = sourceProps(props), host?.configure(source), sync();
    },
    destroy() {
      host?.destroy(), host = void 0;
    }
  };
}
function heatmapScene(props) {
  let runtime = createChartRuntime(), source = sourceProps({ ...props, animate: !1 }), date = new Date(props.currentDate), plan = heatmapPlan(source, props.width ?? 720, date);
  try {
    return runtime.render(heatmapDefinition(source, props.width ?? 720, props.id, { at: null, origin: () => null, now: () => 0 }, () => null, date), {
      width: plan.chartWidth,
      height: plan.chartHeight + (props.gap ?? 2) / 2
    });
  } finally {
    runtime.destroy();
  }
}
export {
  heatmapScene,
  mountHeatmap
};
