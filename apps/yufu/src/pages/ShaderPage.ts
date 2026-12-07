import { Command, Component, Head, Mount, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Effect, Option, Schema, Stream } from "effect";

import { BlendMode, blendCss, blendOperation, BLEND_MODES, MAX_LAYERS } from "../shader/layers";
import {
  activeParams,
  COLOR_PARAMS,
  defaultsFor,
  GEOMETRY_PARAMS,
  GLOBAL_PARAM_KEYS,
  PARAMS,
  ParamKey,
  ParamSpec,
  PresetId,
  presetById,
  PRESETS,
  ShaderValues,
} from "../shader/presets";
import demoPainting from "../shader/demo-renaissance.jpg";
import { RenderShader, ShaderRenderEvent } from "../shader/RenderShader";
import { Button } from "../ui/uicontext/Button";
import { Slider } from "../ui/uicontext/Slider";
import { liveRegion, sx } from "../ui/uicontext/Sx";
import { Toggle } from "../ui/uicontext/Toggle";
import { squareCorners, styles } from "./shader.stylex";

const ShaderStatus = Schema.Literals(["pending", "ready", "error", "lost"]);
type ShaderStatus = typeof ShaderStatus.Type;

const LayerModel = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  preset: PresetId,
  values: ShaderValues,
  animate: Schema.Boolean,
  image: Schema.NullOr(Schema.Struct({ url: Schema.String, name: Schema.String })),
  draftSource: Schema.String,
  source: Schema.String,
  status: ShaderStatus,
  error: Schema.NullOr(Schema.String),
  notice: Schema.NullOr(Schema.String),
  opacity: Schema.Number,
  blend: BlendMode,
});
type Layer = typeof LayerModel.Type;

export const ShaderPageModel = Schema.Struct({
  layers: Schema.Array(LayerModel),
  selected: Schema.String,
  nextLayer: Schema.Number,
  imageUrls: Schema.Array(Schema.String),
});
export type ShaderPageModel = typeof ShaderPageModel.Type;

export const ShaderPageMessage = UiSchema.TaggedEnum({
  ClickedAddLayer: {},
  ClickedRemoveLayer: { layer: Schema.String },
  ClickedMoveLayer: { layer: Schema.String, direction: Schema.Literals(["up", "down"]) },
  DroppedLayer: { layer: Schema.String, target: Schema.String },
  PickedLayer: { layer: Schema.String },
  RenamedLayer: { layer: Schema.String, name: Schema.String },
  MovedOpacity: { value: Schema.Number },
  PickedBlend: { blend: BlendMode },
  PickedPreset: { preset: PresetId },
  MovedParam: { key: ParamKey, value: Schema.Number },
  ToggledAnimation: {},
  PickedImage: { file: Schema.instanceOf(File) },
  LoadedImage: { layer: Schema.String, url: Schema.String, name: Schema.String },
  RefusedFile: { layer: Schema.String, log: Schema.String },
  RemovedImage: {},
  EditedSource: { source: Schema.String },
  AppliedSource: {},
  Reset: {},
  ClickedSavePng: {},
  CompiledShader: { layer: Schema.String },
  FailedShader: { layer: Schema.String, log: Schema.String },
  FailedImage: { layer: Schema.String, url: Schema.NullOr(Schema.String), log: Schema.String },
  FailedContext: { layer: Schema.String, log: Schema.String },
});
export type ShaderPageMessage = typeof ShaderPageMessage.Type;

const STATUS_TEXT = {
  pending: "Compiling shader…",
  error: "Shader failed to compile.",
  lost: "Graphics context lost.",
} satisfies Readonly<Record<Exclude<ShaderStatus, "ready">, string>>;

const PRESET_CHOICES: ReadonlyArray<{ readonly id: PresetId; readonly label: string }> = [
  ...PRESETS.map((preset) => ({ id: preset.id, label: preset.label })),
  { id: "custom", label: "Custom" },
];

const asPresetId = (value: string): PresetId =>
  Option.getOrThrow(Schema.decodeUnknownOption(PresetId)(value));

const asBlendMode = (value: string): BlendMode =>
  Option.getOrThrow(Schema.decodeUnknownOption(BlendMode)(value));

const percent = (value: number) => `${Math.round(value * 100)}%`;

const withLayerSource = (layer: Layer, source: string): Layer =>
  source === layer.source ? layer : { ...layer, source, status: "pending", error: null };

const makeLayer = (
  id: string,
  animate: boolean,
  preset: PresetId = "ripple",
  opacity = 1,
  blend: BlendMode = "normal",
  name = "Layer",
): Layer => {
  const effect = presetById(preset);
  return {
    id,
    name,
    preset,
    values: defaultsFor(preset),
    animate,
    image: null,
    draftSource: effect.source,
    source: effect.source,
    status: "pending",
    error: null,
    notice: null,
    opacity,
    blend,
  };
};

const selectedLayer = (model: ShaderPageModel): Layer =>
  model.layers.find((layer) => layer.id === model.selected) ?? model.layers[0]!;

const motionAllowed = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== true;

const LoadImage = Command.make(
  "shader/LoadImage",
  { args: { layer: Schema.String, file: Schema.instanceOf(File) } },
  ({ layer, file }) =>
    Effect.sync(() =>
      ShaderPageMessage.LoadedImage({
        layer,
        url: URL.createObjectURL(file),
        name: file.name,
      }),
    ),
);

const RevokeImage = Command.make(
  "shader/RevokeImage",
  { args: { url: Schema.String } },
  ({ url }) => Effect.sync(() => URL.revokeObjectURL(url)),
);

const SavePng = Command.make(
  "shader/SavePng",
  { args: { fileName: Schema.String } },
  ({ fileName }) =>
    Effect.sync(() => {
      const canvases = [
        ...document.querySelectorAll<HTMLCanvasElement>("canvas[data-shader-layer]"),
      ];
      const [first] = canvases;
      if (first === undefined) return;
      const output = document.createElement("canvas");
      output.width = first.width;
      output.height = first.height;
      const context = output.getContext("2d");
      if (context === null) return;
      context.fillStyle = "#0b0b0d";
      context.fillRect(0, 0, output.width, output.height);
      for (const canvas of canvases) {
        const opacity = Number(canvas.dataset.opacity ?? "1");
        const blend = canvas.dataset.blend;
        context.globalAlpha = Math.min(1, Math.max(0, opacity));
        context.globalCompositeOperation =
          blend === undefined
            ? "source-over"
            : (blendOperation[blend as BlendMode] ?? "source-over");
        context.drawImage(canvas, 0, 0, output.width, output.height);
      }
      const link = document.createElement("a");
      link.href = output.toDataURL("image/png");
      link.download = fileName;
      document.body.append(link);
      link.click();
      link.remove();
    }),
);

export const RevokeOnUnmount = Mount.make(
  "shader/RevokeOnUnmount",
  { args: { urls: Schema.Array(Schema.String) } },
  (_node, args, changes) =>
    Effect.acquireRelease(
      Effect.sync(() => new Set(args.urls)),
      (urls) =>
        Effect.sync(() => {
          for (const url of urls) URL.revokeObjectURL(url);
        }),
    ).pipe(
      Effect.flatMap((urls) =>
        Stream.runForEach(changes, ({ urls: next }) =>
          Effect.sync(() => {
            urls.clear();
            for (const url of next) urls.add(url);
          }),
        ),
      ),
      Effect.as(Component.noop),
    ),
);

const isImage = (file: File) =>
  file.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|svg)$/iu.test(file.name);

const pickedFile = (files: ReadonlyArray<File>, layer: string) => {
  const [file] = files;
  if (file === undefined) return undefined;
  return isImage(file)
    ? ShaderPageMessage.PickedImage({ file })
    : ShaderPageMessage.RefusedFile({ layer, log: "That file is not an image." });
};

export const ShaderPage = Html.component({
  name: "ShaderPage",
  model: ShaderPageModel,
  message: ShaderPageMessage,
  restore: false,
}).make({
  init: () => {
    const first = makeLayer("layer-1", motionAllowed(), "ripple", 1, "normal", "Layer 1");
    return { layers: [first], selected: first.id, nextLayer: 2, imageUrls: [] };
  },
  update: ($, message) =>
    ShaderPageMessage.match(message, {
      ClickedAddLayer: () => {
        if ($.model.layers.length >= MAX_LAYERS) return $.model;
        const layer = makeLayer(
          `layer-${$.model.nextLayer}`,
          motionAllowed(),
          "bloom",
          0.65,
          "screen",
          `Layer ${$.model.nextLayer}`,
        );
        return {
          ...$.model,
          layers: [...$.model.layers, layer],
          selected: layer.id,
          nextLayer: $.model.nextLayer + 1,
        };
      },
      ClickedRemoveLayer: ({ layer }) => {
        if ($.model.layers.length === 1) return $.model;
        const index = $.model.layers.findIndex((candidate) => candidate.id === layer);
        if (index < 0) return $.model;
        const removed = $.model.layers[index]!;
        const layers = $.model.layers.filter((candidate) => candidate.id !== layer);
        const selected =
          $.model.selected === layer
            ? layers[Math.min(index, layers.length - 1)]!.id
            : $.model.selected;
        const step = $.evolve({ layers, selected });
        return removed.image === null
          ? step
          : step.run(RevokeImage.make({ url: removed.image.url }).pipe(Command.asNoop));
      },
      ClickedMoveLayer: ({ layer, direction }) => {
        const index = $.model.layers.findIndex((candidate) => candidate.id === layer);
        const target = direction === "up" ? index + 1 : index - 1;
        if (index < 0 || target < 0 || target >= $.model.layers.length) return $.model;
        const layers = [...$.model.layers];
        const moving = layers[index]!;
        layers[index] = layers[target]!;
        layers[target] = moving;
        return { ...$.model, layers };
      },
      DroppedLayer: ({ layer, target }) => {
        const source = $.model.layers.findIndex((candidate) => candidate.id === layer);
        const targetIndex = $.model.layers.findIndex((candidate) => candidate.id === target);
        if (source < 0 || targetIndex < 0 || source === targetIndex) return $.model;
        const layers = [...$.model.layers];
        const [moving] = layers.splice(source, 1);
        if (moving === undefined) return $.model;
        layers.splice(targetIndex, 0, moving);
        return { ...$.model, layers };
      },
      PickedLayer: ({ layer }) =>
        $.model.layers.some((candidate) => candidate.id === layer)
          ? $.evolve({ selected: layer })
          : $.model,
      RenamedLayer: ({ layer, name }) =>
        $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer ? { ...candidate, name } : candidate,
          ),
        }),
      MovedOpacity: ({ value }) =>
        $.evolve({
          layers: $.model.layers.map((layer) =>
            layer.id === $.model.selected
              ? { ...layer, opacity: Math.min(1, Math.max(0, value)) }
              : layer,
          ),
        }),
      PickedBlend: ({ blend }) =>
        $.evolve({
          layers: $.model.layers.map((layer) =>
            layer.id === $.model.selected ? { ...layer, blend } : layer,
          ),
        }),
      PickedPreset: ({ preset }) => {
        const layer = selectedLayer($.model);
        const next = presetById(preset);
        const updated = withLayerSource(
          {
            ...layer,
            preset,
            values: defaultsFor(preset),
            draftSource: next.source,
            notice: null,
          },
          next.source,
        );
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? updated : candidate,
          ),
        });
      },
      MovedParam: ({ key, value }) => {
        const layer = selectedLayer($.model);
        const updated = { ...layer, values: { ...layer.values, [key]: value } };
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? updated : candidate,
          ),
        });
      },
      ToggledAnimation: () => {
        const layer = selectedLayer($.model);
        const updated = { ...layer, animate: !layer.animate };
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? updated : candidate,
          ),
        });
      },
      PickedImage: ({ file }) => $.run(LoadImage.make({ layer: $.model.selected, file })),
      LoadedImage: ({ layer, url, name }) => {
        if (!$.model.layers.some((candidate) => candidate.id === layer)) {
          return $.run(RevokeImage.make({ url }).pipe(Command.asNoop));
        }
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer
              ? { ...candidate, image: { url, name }, notice: null }
              : candidate,
          ),
          imageUrls: $.model.imageUrls.includes(url)
            ? $.model.imageUrls
            : [...$.model.imageUrls, url],
        });
      },
      RemovedImage: () => {
        const layer = selectedLayer($.model);
        const previous = layer.image?.url;
        const step = $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? { ...candidate, image: null, notice: null } : candidate,
          ),
        });
        return previous === undefined
          ? step
          : step.run(RevokeImage.make({ url: previous }).pipe(Command.asNoop));
      },
      RefusedFile: ({ layer, log }) =>
        $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer ? { ...candidate, notice: log } : candidate,
          ),
        }),
      EditedSource: ({ source }) => {
        const layer = selectedLayer($.model);
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? { ...candidate, draftSource: source } : candidate,
          ),
        });
      },
      AppliedSource: () => {
        const layer = selectedLayer($.model);
        const updated = withLayerSource(layer, layer.draftSource);
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? updated : candidate,
          ),
        });
      },
      Reset: () => {
        const layer = selectedLayer($.model);
        const preset = presetById(layer.preset);
        const updated: Layer = {
          ...layer,
          values: defaultsFor(layer.preset),
          draftSource: preset.source,
          source: preset.source,
          status: preset.source === layer.source ? layer.status : "pending",
          notice: null,
          error: null,
        };
        return $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer.id ? updated : candidate,
          ),
        });
      },
      ClickedSavePng: () =>
        $.run(SavePng.make({ fileName: "yufu-studio.png" }).pipe(Command.asNoop)),
      CompiledShader: ({ layer }) =>
        $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer ? { ...candidate, status: "ready", error: null } : candidate,
          ),
        }),
      FailedShader: ({ layer, log }) =>
        $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer ? { ...candidate, status: "error", error: log } : candidate,
          ),
        }),
      FailedImage: ({ layer, url, log }) => {
        const current = $.model.layers.find((candidate) => candidate.id === layer);
        if (current === undefined) return $.model;
        const isCurrent = url === null ? current.image === null : current.image?.url === url;
        if (!isCurrent) return $.model;
        const step = $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer ? { ...candidate, image: null, notice: log } : candidate,
          ),
        });
        return url === null ? step : step.run(RevokeImage.make({ url }).pipe(Command.asNoop));
      },
      FailedContext: ({ layer, log }) =>
        $.evolve({
          layers: $.model.layers.map((candidate) =>
            candidate.id === layer
              ? { ...candidate, status: "lost", error: null, notice: log }
              : candidate,
          ),
        }),
    }),
  head: () => [Head.title("Shader editor · Yufugumi and Company")],
  view: (h, model) => {
    const layer = selectedLayer(model);
    const params = activeParams(layer.preset);
    const effectParams = params.filter(
      (spec) => spec.key !== "speed" && !GLOBAL_PARAM_KEYS.has(spec.key),
    );
    const paramSlider = (spec: ParamSpec) =>
      Slider(h, {
        key: `param-${spec.key}`,
        label: spec.label,
        value: layer.values[spec.key],
        min: spec.min,
        max: spec.max,
        step: spec.step,
        format: spec.format,
        onMove: (value) => ShaderPageMessage.MovedParam({ key: spec.key, value }),
      });
    return h.article
      .attrs({ ...sx(styles.page, squareCorners) })
      .onMount(RevokeOnUnmount({ urls: model.imageUrls }))
      .children(
        h.h1.attrs({ ...sx(styles.srOnly) }).children("Shader editor"),
        h.div.attrs({ ...sx(styles.workspace) }).children(
          h.div.attrs({ ...sx(styles.stage) }).children(
            h.div.attrs({ ...sx(styles.stageFrame) }).children(
              model.layers.map((candidate, index) =>
                h.canvas
                  .key(candidate.id)
                  .attrs({
                    ...sx(styles.layerCanvas),
                    "data-shader-layer": candidate.id,
                    "data-opacity": String(candidate.opacity),
                    "data-blend": candidate.blend,
                    role: "img",
                    "aria-label": `Shader layer ${index + 1}`,
                    style: `opacity:${candidate.opacity};mix-blend-mode:${blendCss[candidate.blend]}`,
                  })
                  .onMount(
                    RenderShader({
                      source: candidate.source,
                      imageUrl: candidate.image?.url ?? null,
                      animate: candidate.animate,
                      values: candidate.values,
                    }).pipe(
                      Mount.map((event) =>
                        ShaderRenderEvent.match(event, {
                          CompiledShader: () =>
                            ShaderPageMessage.CompiledShader({ layer: candidate.id }),
                          FailedShader: ({ log }) =>
                            ShaderPageMessage.FailedShader({ layer: candidate.id, log }),
                          FailedImage: ({ log, url }) =>
                            ShaderPageMessage.FailedImage({
                              layer: candidate.id,
                              url,
                              log,
                            }),
                          FailedContext: ({ log }) =>
                            ShaderPageMessage.FailedContext({ layer: candidate.id, log }),
                        }),
                      ),
                    ),
                  ),
              ),
            ),
            layer.status === "ready"
              ? null
              : h.p
                  .attrs({
                    role: "status",
                    ...sx(
                      liveRegion.quiet,
                      styles.status,
                      (layer.status === "error" || layer.status === "lost") && styles.statusError,
                    ),
                  })
                  .children(STATUS_TEXT[layer.status]),
            layer.notice === null
              ? null
              : h.p.attrs({ role: "alert", ...sx(styles.notice) }).children(layer.notice),
            layer.error === null
              ? null
              : h.pre.attrs({ role: "alert", ...sx(styles.error) }).children(layer.error),
          ),
          h.div.attrs({ ...sx(styles.panel, styles.metaPanel) }).children(
            h.section.attrs({ ...sx(styles.section) }).children(
              h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Layers"),
              h.div.attrs({ ...sx(styles.layerList) }).children(
                [...model.layers]
                  .map((candidate, index) => ({ candidate, index }))
                  .reverse()
                  .map(({ candidate, index }) => {
                    const isSelected = candidate.id === layer.id;
                    const name = candidate.name.trim() === "" ? "Untitled layer" : candidate.name;
                    return h.div
                      .key(candidate.id)
                      .attrs({ "data-layer-row": candidate.id, ...sx(styles.layerRow) })
                      .draggable(
                        { "application/x-shader-layer": candidate.id },
                        { effectAllowed: "move" },
                      )
                      .dropTarget({
                        accepts: ["application/x-shader-layer"],
                        dropEffect: "move",
                      })
                      .on("drop", ({ data }) => {
                        const dragged = data["application/x-shader-layer"];
                        return dragged === undefined
                          ? undefined
                          : ShaderPageMessage.DroppedLayer({
                              layer: dragged,
                              target: candidate.id,
                            });
                      })
                      .children(
                        Button(h, {
                          size: "sm",
                          emphasis: "ghost",
                          style: isSelected
                            ? [styles.layerButton, styles.layerButtonActive]
                            : styles.layerButton,
                        })
                          .on("click", ShaderPageMessage.PickedLayer({ layer: candidate.id }))
                          .children(
                            h.img.attrs({
                              src: candidate.image?.url ?? demoPainting,
                              alt: "",
                              "aria-hidden": "true",
                              ...sx(styles.layerThumb),
                            }),
                            h.span
                              .attrs({ ...sx(styles.layerName) })
                              .children(`${name} · ${presetById(candidate.preset).label}`),
                          ),
                        index < model.layers.length - 1
                          ? Button(h, {
                              size: "sm",
                              emphasis: "ghost",
                              style: styles.layerAction,
                            })
                              .attrs({ "aria-label": `Move ${name} up` })
                              .on(
                                "click",
                                ShaderPageMessage.ClickedMoveLayer({
                                  layer: candidate.id,
                                  direction: "up",
                                }),
                              )
                              .children("↑")
                          : null,
                        index > 0
                          ? Button(h, {
                              size: "sm",
                              emphasis: "ghost",
                              style: styles.layerAction,
                            })
                              .attrs({ "aria-label": `Move ${name} down` })
                              .on(
                                "click",
                                ShaderPageMessage.ClickedMoveLayer({
                                  layer: candidate.id,
                                  direction: "down",
                                }),
                              )
                              .children("↓")
                          : null,
                        model.layers.length > 1
                          ? Button(h, {
                              size: "sm",
                              emphasis: "ghost",
                              style: styles.layerAction,
                            })
                              .attrs({ "aria-label": `Remove ${name}` })
                              .on(
                                "click",
                                ShaderPageMessage.ClickedRemoveLayer({
                                  layer: candidate.id,
                                }),
                              )
                              .children("×")
                          : null,
                      );
                  }),
              ),
              h.p
                .attrs({ ...sx(styles.hint) })
                .children("Drag a layer to reorder, or use the arrows."),
              Button(h, { size: "sm", emphasis: "outline" })
                .attrs(model.layers.length >= MAX_LAYERS ? { disabled: "" } : {})
                .on("click", ShaderPageMessage.ClickedAddLayer())
                .children("Add layer"),
            ),
            h.section.attrs({ ...sx(styles.section) }).children(
              h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Layer"),
              h.label.attrs({ ...sx(styles.field) }).children(
                h.span.children("Name"),
                h.input
                  .attrs({
                    type: "text",
                    spellcheck: "false",
                    "aria-label": "Layer name",
                    ...sx(styles.textInput),
                  })
                  .value(layer.name)
                  .on("input", ({ value }) =>
                    ShaderPageMessage.RenamedLayer({ layer: layer.id, name: value }),
                  ),
              ),
              Slider(h, {
                key: "layer-opacity",
                label: "Opacity",
                value: layer.opacity,
                min: 0,
                max: 1,
                step: 0.01,
                format: percent,
                onMove: (value) => ShaderPageMessage.MovedOpacity({ value }),
              }),
              h.label.attrs({ ...sx(styles.field) }).children(
                h.span.children("Blend"),
                h.select
                  .attrs({ "aria-label": "Blend mode", ...sx(styles.presetSelect) })
                  .value(layer.blend)
                  .on("change", ({ value }) =>
                    ShaderPageMessage.PickedBlend({ blend: asBlendMode(value) }),
                  )
                  .children(
                    BLEND_MODES.map((mode) =>
                      h.option.attrs({ value: mode.id }).children(mode.label),
                    ),
                  ),
              ),
            ),
            h.section.attrs({ ...sx(styles.section) }).children(
              h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Effect"),
              h.select
                .attrs({ "aria-label": "Effect", ...sx(styles.presetSelect) })
                .value(layer.preset)
                .on("change", ({ value }) =>
                  ShaderPageMessage.PickedPreset({ preset: asPresetId(value) }),
                )
                .children(
                  PRESET_CHOICES.map((choice) =>
                    h.option.attrs({ value: choice.id }).children(choice.label),
                  ),
                ),
            ),
            h.section.attrs({ ...sx(styles.section) }).children(
              h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Image"),
              h.div.attrs({ ...sx(styles.imageRow) }).children(
                h.label
                  .attrs({ ...sx(styles.dropZone) })
                  .dropTarget({ accepts: ["Files"], dropEffect: "copy" })
                  .on("drop", ({ files }) => pickedFile(files, layer.id))
                  .children(
                    h.input
                      .attrs({
                        type: "file",
                        accept: "image/*",
                        ...sx(styles.fileInput),
                      })
                      .value("")
                      .on("change", ({ files }) => pickedFile(files, layer.id)),
                    h.span
                      .attrs({ ...sx(styles.dropName) })
                      .children(
                        layer.image === null
                          ? "Choose an image or drop one here"
                          : layer.image.name,
                      ),
                  ),
                layer.image === null
                  ? null
                  : Button(h, { size: "sm", emphasis: "ghost" })
                      .on("click", ShaderPageMessage.RemovedImage())
                      .children("Remove"),
              ),
            ),
          ),
          h.div.attrs({ ...sx(styles.panel, styles.controlsPanel) }).children(
            h.section.attrs({ ...sx(styles.section) }).children(
              h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Motion"),
              h.div.attrs({ ...sx(styles.toggleRow) }).children(
                Toggle(h, { pressed: layer.animate })
                  .on("click", ShaderPageMessage.ToggledAnimation())
                  .children(layer.animate ? "Animation on" : "Animation off"),
              ),
              params.some((spec) => spec.key === "speed") ? paramSlider(PARAMS.speed) : null,
            ),
            h.section
              .attrs({ ...sx(styles.section) })
              .children(
                h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Controls"),
                ...effectParams.map(paramSlider),
              ),
            h.section
              .attrs({ ...sx(styles.section) })
              .children(
                h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Geometry"),
                ...GEOMETRY_PARAMS.map(paramSlider),
              ),
            h.section
              .attrs({ ...sx(styles.section) })
              .children(
                h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Color"),
                ...COLOR_PARAMS.map(paramSlider),
              ),
            layer.preset === "custom"
              ? h.section.attrs({ ...sx(styles.section) }).children(
                  h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Shader"),
                  h.textarea
                    .attrs({
                      spellcheck: "false",
                      "aria-label": "Fragment shader source",
                      ...sx(styles.editor),
                    })
                    .value(layer.draftSource)
                    .on("input", ({ value }) => ShaderPageMessage.EditedSource({ source: value })),
                  h.div
                    .attrs({ ...sx(styles.toggleRow) })
                    .children(
                      Button(h, { size: "sm", tone: "primary" })
                        .on("click", ShaderPageMessage.AppliedSource())
                        .children("Apply"),
                      h.p
                        .attrs({ ...sx(styles.hint) })
                        .children("Edit the fragment shader, then apply to recompile."),
                    ),
                  h.p
                    .attrs({ ...sx(styles.hint) })
                    .children("Reset returns to the starting shader."),
                )
              : null,
            h.div
              .attrs({ ...sx(styles.actions) })
              .children(
                Button(h, { emphasis: "ghost" })
                  .on("click", ShaderPageMessage.Reset())
                  .children("Reset"),
                Button(h, { tone: "primary" })
                  .on("click", ShaderPageMessage.ClickedSavePng())
                  .children("Save PNG"),
              ),
          ),
        ),
      );
  },
});
