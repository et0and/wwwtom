import { Command, Head, Mount, UiSchema } from "@effect/ui";
import { Html } from "@effect/ui/html";
import { Effect, Option, Schema } from "effect";

import {
  activeParams,
  defaultsFor,
  PARAMS,
  ParamKey,
  PresetId,
  presetById,
  PRESETS,
  ShaderValues,
} from "../shader/presets";
import { RenderShader, ShaderRenderEvent } from "../shader/RenderShader";
import { Button } from "../ui/uicontext/Button";
import { SegmentedControl } from "../ui/uicontext/SegmentedControl";
import { Slider } from "../ui/uicontext/Slider";
import { liveRegion, sx } from "../ui/uicontext/Sx";
import { Toggle } from "../ui/uicontext/Toggle";
import { styles } from "./shader.stylex";

const ShaderStatus = Schema.Literals(["pending", "ready", "error", "lost"]);
type ShaderStatus = typeof ShaderStatus.Type;

export const ShaderPageModel = Schema.Struct({
  preset: PresetId,
  values: ShaderValues,
  animate: Schema.Boolean,
  image: Schema.NullOr(Schema.Struct({ url: Schema.String, name: Schema.String })),
  draftSource: Schema.String,
  source: Schema.String,
  status: ShaderStatus,
  error: Schema.NullOr(Schema.String),
  notice: Schema.NullOr(Schema.String),
});
export type ShaderPageModel = typeof ShaderPageModel.Type;

export const ShaderPageMessage = UiSchema.TaggedEnum({
  PickedPreset: { preset: PresetId },
  MovedParam: { key: ParamKey, value: Schema.Number },
  ToggledAnimation: {},
  PickedImage: { file: Schema.instanceOf(File) },
  LoadedImage: { url: Schema.String, name: Schema.String },
  RemovedImage: {},
  EditedSource: { source: Schema.String },
  AppliedSource: {},
  Reset: {},
  ClickedSavePng: {},
  CompiledShader: {},
  FailedShader: { log: Schema.String },
  FailedImage: { log: Schema.String },
  FailedContext: { log: Schema.String },
});
export type ShaderPageMessage = typeof ShaderPageMessage.Type;

const STATUS_TEXT = {
  pending: "Compiling shader…",
  ready: "Shader compiled.",
  error: "Shader failed to compile.",
  lost: "Graphics context lost.",
} satisfies Readonly<Record<ShaderStatus, string>>;

const PRESET_SEGMENTS: ReadonlyArray<{ readonly value: PresetId; readonly label: string }> = [
  ...PRESETS.map((preset) => ({ value: preset.id, label: preset.label })),
  { value: "custom", label: "Custom" },
];

const asPresetId = (value: string): PresetId =>
  Option.getOrThrow(Schema.decodeUnknownOption(PresetId)(value));

const PENDING: Pick<ShaderPageModel, "status" | "error"> = {
  status: "pending",
  error: null,
};

// A source the mount already holds needs no recompile, so leave the status
// alone instead of waiting for a compile event that never comes.
const withSource = (model: ShaderPageModel, source: string): ShaderPageModel =>
  source === model.source ? model : { ...model, source, ...PENDING };

const LoadImage = Command.make(
  "shader/LoadImage",
  { args: { file: Schema.instanceOf(File) } },
  ({ file }) =>
    Effect.sync(() =>
      ShaderPageMessage.LoadedImage({
        url: URL.createObjectURL(file),
        name: file.name,
      }),
    ),
);

const SavePng = Command.make("shader/SavePng", { args: { preset: PresetId } }, ({ preset }) =>
  Effect.sync(() => {
    const canvas = document.getElementById("shader-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `yufu-${preset}.png`;
    document.body.append(link);
    link.click();
    link.remove();
  }),
);

const RevokeImage = Command.make(
  "shader/RevokeImage",
  { args: { url: Schema.String } },
  ({ url }) => Effect.sync(() => URL.revokeObjectURL(url)),
);

const isImage = (file: File) =>
  file.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|svg)$/iu.test(file.name);

const pickedFile = (files: ReadonlyArray<File>) => {
  const [file] = files;
  if (file === undefined) return undefined;
  return isImage(file)
    ? ShaderPageMessage.PickedImage({ file })
    : ShaderPageMessage.FailedImage({ log: "That file is not an image." });
};

export const ShaderPage = Html.component({
  name: "ShaderPage",
  model: ShaderPageModel,
  message: ShaderPageMessage,
  restore: false,
}).make({
  init: () => ({
    preset: "ripple",
    values: defaultsFor("ripple"),
    animate: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== true,
    image: null,
    draftSource: presetById("ripple").source,
    source: presetById("ripple").source,
    status: "pending",
    error: null,
    notice: null,
  }),
  update: ($, message) =>
    ShaderPageMessage.match(message, {
      PickedPreset: ({ preset }) => {
        const next = presetById(preset);
        return withSource(
          {
            ...$.model,
            preset,
            values: defaultsFor(preset),
            draftSource: next.source,
          },
          next.source,
        );
      },
      MovedParam: ({ key, value }) => $.evolve({ values: { ...$.model.values, [key]: value } }),
      ToggledAnimation: () => $.evolve({ animate: !$.model.animate }),
      PickedImage: ({ file }) => $.evolve({ notice: null }).run(LoadImage.make({ file })),
      LoadedImage: ({ url, name }) => {
        const previous = $.model.image?.url;
        const step = $.evolve({ image: { url, name }, notice: null });
        return previous === undefined
          ? step
          : step.run(RevokeImage.make({ url: previous }).pipe(Command.asNoop));
      },
      RemovedImage: () => {
        const previous = $.model.image?.url;
        const step = $.evolve({ image: null, notice: null });
        return previous === undefined
          ? step
          : step.run(RevokeImage.make({ url: previous }).pipe(Command.asNoop));
      },
      EditedSource: ({ source }) => $.evolve({ draftSource: source }),
      AppliedSource: () => withSource($.model, $.model.draftSource),
      Reset: () => {
        const preset = presetById($.model.preset);
        return withSource(
          {
            ...$.model,
            values: defaultsFor($.model.preset),
            draftSource: preset.source,
          },
          preset.source,
        );
      },
      ClickedSavePng: () => $.run(SavePng.make({ preset: $.model.preset }).pipe(Command.asNoop)),
      CompiledShader: () => $.evolve({ status: "ready", error: null }),
      FailedShader: ({ log }) => $.evolve({ status: "error", error: log }),
      FailedImage: ({ log }) => $.evolve({ notice: log }),
      FailedContext: ({ log }) => $.evolve({ status: "lost", error: null, notice: log }),
    }),
  head: () => [Head.title("Shader editor · Yufugumi and Company")],
  view: (h, model) => {
    const params = activeParams(model.preset);
    return h.article.attrs({ ...sx(styles.page) }).children(
      h.header.children(
        h.p.attrs({ ...sx(styles.kicker) }).children("EXPERIMENT"),
        h.h1.attrs({ ...sx(styles.title) }).children("Shader editor"),
        h.p
          .attrs({ ...sx(styles.intro) })
          .children(
            "Load an image, try a preset, and tune the shader until it feels right.",
            " Save what you like as a PNG.",
          ),
      ),
      h.div.attrs({ ...sx(styles.workspace) }).children(
        h.div.attrs({ ...sx(styles.stage) }).children(
          h.div.attrs({ ...sx(styles.stageFrame) }).children(
            h.canvas
              .attrs({
                id: "shader-canvas",
                role: "img",
                "aria-label": "Shader preview",
                ...sx(styles.canvas),
              })
              .onMount(
                RenderShader({
                  source: model.source,
                  imageUrl: model.image?.url ?? null,
                  animate: model.animate,
                  values: model.values,
                }).pipe(
                  Mount.map((event) =>
                    ShaderRenderEvent.match(event, {
                      CompiledShader: () => ShaderPageMessage.CompiledShader(),
                      FailedShader: ({ log }) => ShaderPageMessage.FailedShader({ log }),
                      FailedImage: ({ log }) => ShaderPageMessage.FailedImage({ log }),
                      FailedContext: ({ log }) => ShaderPageMessage.FailedContext({ log }),
                    }),
                  ),
                ),
              ),
            h.span
              .attrs({ ...sx(styles.caption) })
              .children(model.image === null ? "Demo image" : model.image.name),
          ),
          h.p
            .attrs({
              role: "status",
              ...sx(
                liveRegion.quiet,
                styles.status,
                (model.status === "error" || model.status === "lost") && styles.statusError,
              ),
            })
            .children(STATUS_TEXT[model.status]),
          model.notice === null
            ? null
            : h.p.attrs({ role: "alert", ...sx(styles.notice) }).children(model.notice),
          model.error === null
            ? null
            : h.pre.attrs({ role: "alert", ...sx(styles.error) }).children(model.error),
        ),
        h.div.attrs({ ...sx(styles.panel) }).children(
          h.section.attrs({ ...sx(styles.section) }).children(
            h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Preset"),
            h.select
              .attrs({
                "aria-label": "Preset",
                ...sx(styles.presetSelect, styles.presetNarrow),
              })
              .value(model.preset)
              .on("change", ({ value }) =>
                ShaderPageMessage.PickedPreset({ preset: asPresetId(value) }),
              )
              .children(
                PRESET_SEGMENTS.map((segment) =>
                  h.option.attrs({ value: segment.value }).children(segment.label),
                ),
              ),
            h.div.attrs({ ...sx(styles.presetWide) }).children(
              SegmentedControl(h, {
                key: "preset",
                label: "Preset",
                value: model.preset,
                options: PRESET_SEGMENTS,
                fullWidth: true,
                size: "sm",
                onChange: (value) => ShaderPageMessage.PickedPreset({ preset: asPresetId(value) }),
              }),
            ),
          ),
          h.section.attrs({ ...sx(styles.section) }).children(
            h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Image"),
            h.div.attrs({ ...sx(styles.imageRow) }).children(
              h.label
                .attrs({ ...sx(styles.dropZone) })
                .dropTarget({ accepts: ["Files"], dropEffect: "copy" })
                .on("drop", ({ files }) => pickedFile(files))
                .children(
                  h.input
                    .attrs({
                      type: "file",
                      accept: "image/*",
                      ...sx(styles.fileInput),
                    })
                    .value("")
                    .on("change", ({ files }) => pickedFile(files)),
                  h.span
                    .attrs({ ...sx(styles.dropName) })
                    .children(
                      model.image === null ? "Choose an image or drop one here" : model.image.name,
                    ),
                ),
              model.image === null
                ? null
                : Button(h, { size: "sm", emphasis: "ghost" })
                    .on("click", ShaderPageMessage.RemovedImage())
                    .children("Remove"),
            ),
          ),
          h.section.attrs({ ...sx(styles.section) }).children(
            h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Motion"),
            h.div.attrs({ ...sx(styles.toggleRow) }).children(
              Toggle(h, { pressed: model.animate })
                .on("click", ShaderPageMessage.ToggledAnimation())
                .children(model.animate ? "Animation on" : "Animation off"),
            ),
            params.some((spec) => spec.key === "speed")
              ? Slider(h, {
                  key: "motion-speed",
                  label: PARAMS.speed.label,
                  value: model.values.speed,
                  min: PARAMS.speed.min,
                  max: PARAMS.speed.max,
                  step: PARAMS.speed.step,
                  format: PARAMS.speed.format,
                  onMove: (value) => ShaderPageMessage.MovedParam({ key: "speed", value }),
                })
              : null,
          ),
          h.section.attrs({ ...sx(styles.section) }).children(
            h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Parameters"),
            ...params
              .filter((spec) => spec.key !== "speed")
              .map((spec) =>
                Slider(h, {
                  key: `param-${spec.key}`,
                  label: spec.label,
                  value: model.values[spec.key],
                  min: spec.min,
                  max: spec.max,
                  step: spec.step,
                  format: spec.format,
                  onMove: (value) => ShaderPageMessage.MovedParam({ key: spec.key, value }),
                }),
              ),
          ),
          model.preset === "custom"
            ? h.section.attrs({ ...sx(styles.section) }).children(
                h.h2.attrs({ ...sx(styles.sectionTitle) }).children("Shader"),
                h.textarea
                  .attrs({
                    spellcheck: "false",
                    "aria-label": "Fragment shader source",
                    ...sx(styles.editor),
                  })
                  .value(model.draftSource)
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
                h.p.attrs({ ...sx(styles.hint) }).children("Reset returns to the starting shader."),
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
