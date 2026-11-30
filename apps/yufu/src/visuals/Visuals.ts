import * as stylex from "@stylexjs/stylex";
import { UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Schema } from "effect";

import { BarChart } from "../vendor/effect-ui/charts/index";
import { Button } from "../vendor/effect-ui/fluid/button";
import { Tabs } from "../vendor/effect-ui/fluid/tabs";
import { Maximize } from "../vendor/effect-ui/ramka/src/index";
import { styles } from "./styles.stylex";

const sx = (...values: ReadonlyArray<stylex.StyleXStyles>): string =>
  stylex.attrs(...values).class ?? "";

const CHART_KEY = "visuals-requests";
const CHART_ID = "visuals-requests-chart";
const MAXIMIZE_ID = "visuals-requests-maximize";

const requests = (step: number) => [
  { name: "Jan", value: 8 + step },
  { name: "Feb", value: 12 + step },
  { name: "Mar", value: 11 + step },
  { name: "Apr", value: 19 + step },
  { name: "May", value: 16 + step },
  { name: "Jun", value: 23 + step },
];

const Message = UiSchema.TaggedEnum({
  SelectedTab: { value: Schema.String },
  UpdatedData: {},
  ToggledMaximize: { open: Schema.Boolean },
  FocusedBar: { index: Schema.NullOr(Schema.Int) },
});

const Model = Schema.Struct({
  tab: Schema.String,
  step: Schema.Int,
  maximized: Schema.Boolean,
  focused: Schema.NullOr(Schema.Int),
});

export const Visuals = Html.component({
  name: "Visuals",
  model: Model,
  message: Message,
}).make({
  init: () => ({ tab: "overview", step: 0, maximized: false, focused: null }),
  update: {
    SelectedTab: ($, { value }) => $.evolve({ tab: value }),
    UpdatedData: ($) => $.evolve({ step: $.model.step + 1 }),
    ToggledMaximize: ($, { open }) => $.evolve({ maximized: open }),
    FocusedBar: ($, { index }) => $.evolve({ focused: index }),
  },
  view: (h, model) =>
    h.main.class(sx(styles.page)).children(
      h.h1.class(sx(styles.heading)).children("Fluid visuals"),
      h.p
        .class(sx(styles.description))
        .children(
          "Fluid controls, a Bklit chart and Ramka maximization on the native Effect UI host.",
        ),
      Tabs(h, {
        key: "visuals-tabs",
        value: model.tab,
        items: [
          {
            value: "overview",
            label: "Overview",
            panel: "The parent owns the selected tab and the accepted maximize state.",
          },
          {
            value: "data",
            label: "Data",
            panel: `Step ${model.step + 1}. Chart keys and ids stay stable when data changes.`,
          },
        ],
        onSelected: (value) => Message.SelectedTab({ value }),
        ariaLabel: "Visual sections",
        // oxlint-disable-next-line anti-slop/no-shape-in-symbol-names -- Fluid public API prop
        shape: "sharp",
        size: "default",
        reducedMotion: "user",
      }),
      h.div.class(sx(styles.toolbar)).children(
        Button(h, {
          children: ["Update data"],
          ariaLabel: "Update chart data",
          onPress: Message.UpdatedData(),
          variant: "secondary",
          // oxlint-disable-next-line anti-slop/no-shape-in-symbol-names -- Fluid public API prop
          shape: "sharp",
          buttonSize: "default",
        }),
        h.p
          .class(sx(styles.caption))
          .children(
            model.focused === null ? "No bar focused." : `Focused bar ${model.focused + 1}.`,
          ),
      ),
      Maximize(h, {
        key: MAXIMIZE_ID,
        props: {
          id: MAXIMIZE_ID,
          label: "Monthly requests",
          open: model.maximized,
          motion: "snapshot",
          viewTransition: true,
          openLabel: "Maximize monthly requests",
          closeLabel: "Close monthly requests",
        },
        onEmit: {
          RequestedOpen: () => Message.ToggledMaximize({ open: true }),
          RequestedClose: () => Message.ToggledMaximize({ open: false }),
          OpenChanged: ({ open }) => Message.ToggledMaximize({ open }),
          OpenChangeCompleted: () => undefined,
          Failed: () => undefined,
        },
        view: (maximize) =>
          maximize.root(h.div).children(
            maximize.trigger(h.button).class(sx(styles.trigger)).children("Maximize"),
            maximize.content(h.dialog).children(
              maximize.close(h.button).children("Close"),
              maximize.stage(h.div.class(sx(styles.chart))).children(
                BarChart(h, {
                  key: CHART_KEY,
                  props: {
                    id: CHART_ID,
                    data: requests(model.step),
                    ariaLabel: "Monthly requests",
                    ariaDescription: "Requests per month",
                    xDataKey: "name",
                    unit: "requests",
                    width: 640,
                    height: 260,
                    responsive: true,
                    status: "ready",
                    revealSignature: CHART_ID,
                    layers: [
                      { kind: "grid", props: {} },
                      { kind: "xAxis", props: {} },
                      { kind: "yAxis", props: {} },
                      { kind: "bar", props: { dataKey: "value", label: "Requests" } },
                    ],
                  },
                  onEmit: {
                    FocusChanged: ({ index }) => Message.FocusedBar({ index }),
                    PhaseChanged: () => undefined,
                  },
                }),
              ),
            ),
          ),
      }),
    ),
});
