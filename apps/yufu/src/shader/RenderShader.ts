import { Mount, UiSchema } from "@effect/ui";
import { Effect, Queue, Schema, Stream } from "effect";

import { ShaderValues } from "./presets";

export const ShaderRenderEvent = UiSchema.TaggedEnum({
  CompiledShader: {},
  FailedShader: { log: Schema.String },
  FailedImage: { log: Schema.String },
  FailedContext: { log: Schema.String },
});
export type ShaderRenderEvent = typeof ShaderRenderEvent.Type;

const VERTEX_SOURCE = `#version 300 es
void main() {
  vec2 position = vec2(
    float((gl_VertexID << 1) & 2),
    float(gl_VertexID & 2)
  );
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}
`;

type UniformName =
  | "u_image"
  | "u_resolution"
  | "u_imageResolution"
  | "u_time"
  | "u_intensity"
  | "u_frequency"
  | "u_speed"
  | "u_shift"
  | "u_segments";

type UniformLocations = Readonly<Record<UniformName, WebGLUniformLocation | null>>;

interface ShaderArgs {
  readonly source: string;
  readonly imageUrl: string | null;
  readonly animate: boolean;
  readonly values: ShaderValues;
}

interface Renderer {
  readonly gl: WebGL2RenderingContext;
  readonly canvas: HTMLCanvasElement;
  readonly report: (event: ShaderRenderEvent) => void;
  observer: ResizeObserver | null;
  program: WebGLProgram | null;
  uniforms: UniformLocations;
  texture: WebGLTexture | null;
  imageWidth: number;
  imageHeight: number;
  args: ShaderArgs;
  time: number;
  lastFrame: number;
  frame: number | null;
  dirty: boolean;
  contextLost: (event: Event) => void;
}

const uniformsUnset = (): UniformLocations => ({
  u_image: null,
  u_resolution: null,
  u_imageResolution: null,
  u_time: null,
  u_intensity: null,
  u_frequency: null,
  u_speed: null,
  u_shift: null,
  u_segments: null,
});

const cacheUniforms = (gl: WebGL2RenderingContext, program: WebGLProgram): UniformLocations => ({
  u_image: gl.getUniformLocation(program, "u_image"),
  u_resolution: gl.getUniformLocation(program, "u_resolution"),
  u_imageResolution: gl.getUniformLocation(program, "u_imageResolution"),
  u_time: gl.getUniformLocation(program, "u_time"),
  u_intensity: gl.getUniformLocation(program, "u_intensity"),
  u_frequency: gl.getUniformLocation(program, "u_frequency"),
  u_speed: gl.getUniformLocation(program, "u_speed"),
  u_shift: gl.getUniformLocation(program, "u_shift"),
  u_segments: gl.getUniformLocation(program, "u_segments"),
});

const compileShader = (renderer: Renderer, type: number, source: string): WebGLShader | null => {
  const gl = renderer.gl;
  const shader = gl.createShader(type);
  if (shader === null) {
    renderer.report(ShaderRenderEvent.FailedShader({ log: "Could not create a WebGL shader." }));
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS) === true) return shader;
  renderer.report(
    ShaderRenderEvent.FailedShader({
      log: gl.getShaderInfoLog(shader) || "Shader compilation failed.",
    }),
  );
  gl.deleteShader(shader);
  return null;
};

const compileProgram = (renderer: Renderer, source: string): WebGLProgram | null => {
  const gl = renderer.gl;
  const vertex = compileShader(renderer, gl.VERTEX_SHADER, VERTEX_SOURCE);
  if (vertex === null) return null;
  const fragment = compileShader(renderer, gl.FRAGMENT_SHADER, source);
  if (fragment === null) {
    gl.deleteShader(vertex);
    return null;
  }
  const program = gl.createProgram();
  if (program === null) {
    renderer.report(ShaderRenderEvent.FailedShader({ log: "Could not create a WebGL program." }));
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (gl.getProgramParameter(program, gl.LINK_STATUS) === true) return program;
  renderer.report(
    ShaderRenderEvent.FailedShader({
      log: gl.getProgramInfoLog(program) || "Shader program link failed.",
    }),
  );
  gl.deleteProgram(program);
  return null;
};

const installSource = (renderer: Renderer, source: string) => {
  const program = compileProgram(renderer, source);
  if (program === null) return;
  if (renderer.program !== null) renderer.gl.deleteProgram(renderer.program);
  renderer.program = program;
  renderer.uniforms = cacheUniforms(renderer.gl, program);
  renderer.dirty = true;
  renderer.report(ShaderRenderEvent.CompiledShader());
};

const createDemoTexture = (): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 900;
  const context = canvas.getContext("2d");
  if (context === null) return canvas;

  const gradient = context.createLinearGradient(0, 0, 1200, 900);
  gradient.addColorStop(0, "#ff2f87");
  gradient.addColorStop(0.5, "#ff9f1c");
  gradient.addColorStop(1, "#12a4a8");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1200, 900);

  const circles = [
    { x: 220, y: 250, radius: 190 },
    { x: 780, y: 190, radius: 120 },
    { x: 950, y: 640, radius: 230 },
    { x: 380, y: 720, radius: 140 },
  ];
  context.fillStyle = "rgba(255, 255, 255, 0.16)";
  for (const circle of circles) {
    context.beginPath();
    context.arc(circle.x, circle.y, circle.radius, 0, Math.PI * 2);
    context.fill();
  }

  context.strokeStyle = "rgba(255, 255, 255, 0.12)";
  context.lineWidth = 1;
  const columns = Array.from({ length: 21 }, (_, index) => index * 60);
  const rows = Array.from({ length: 16 }, (_, index) => index * 60);
  for (const x of columns) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, 900);
    context.stroke();
  }
  for (const y of rows) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(1200, y);
    context.stroke();
  }

  context.fillStyle = "#fff8ee";
  context.font = "700 220px ui-monospace, 'SF Mono', Menlo, monospace";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText("YUFU", 600, 450);
  return canvas;
};

const uploadTexture = (
  renderer: Renderer,
  source: TexImageSource,
  width: number,
  height: number,
) => {
  const gl = renderer.gl;
  if (renderer.texture === null) return;
  gl.bindTexture(gl.TEXTURE_2D, renderer.texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  renderer.imageWidth = width;
  renderer.imageHeight = height;
  renderer.dirty = true;
};

const uploadDemoTexture = (renderer: Renderer) => {
  const demo = createDemoTexture();
  uploadTexture(renderer, demo, demo.width, demo.height);
};

const loadImage = (url: string): Effect.Effect<HTMLImageElement | null> =>
  Effect.promise(
    () =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => resolve(null);
        image.src = url;
      }),
  );

const set1f = (
  gl: WebGL2RenderingContext,
  location: WebGLUniformLocation | null,
  value: number,
) => {
  if (location !== null) gl.uniform1f(location, value);
};

const set1i = (
  gl: WebGL2RenderingContext,
  location: WebGLUniformLocation | null,
  value: number,
) => {
  if (location !== null) gl.uniform1i(location, value);
};

const set2f = (
  gl: WebGL2RenderingContext,
  location: WebGLUniformLocation | null,
  x: number,
  y: number,
) => {
  if (location !== null) gl.uniform2f(location, x, y);
};

const draw = (renderer: Renderer) => {
  const gl = renderer.gl;
  if (renderer.program === null) return;
  gl.useProgram(renderer.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, renderer.texture);
  set1i(gl, renderer.uniforms.u_image, 0);
  set2f(gl, renderer.uniforms.u_resolution, renderer.canvas.width, renderer.canvas.height);
  set2f(gl, renderer.uniforms.u_imageResolution, renderer.imageWidth, renderer.imageHeight);
  set1f(gl, renderer.uniforms.u_time, renderer.time);
  set1f(gl, renderer.uniforms.u_intensity, renderer.args.values.intensity);
  set1f(gl, renderer.uniforms.u_frequency, renderer.args.values.frequency);
  set1f(gl, renderer.uniforms.u_speed, renderer.args.values.speed);
  set1f(gl, renderer.uniforms.u_shift, renderer.args.values.shift);
  set1f(gl, renderer.uniforms.u_segments, renderer.args.values.segments);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};

const resize = (renderer: Renderer) => {
  const rect = renderer.canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * scale));
  const height = Math.max(1, Math.round(rect.height * scale));
  if (renderer.canvas.width === width && renderer.canvas.height === height) return;
  renderer.canvas.width = width;
  renderer.canvas.height = height;
  renderer.gl.viewport(0, 0, width, height);
  renderer.dirty = true;
};

const startFrames = (renderer: Renderer) => {
  const frame = (now: number) => {
    renderer.frame = requestAnimationFrame(frame);
    const elapsed = renderer.lastFrame === 0 ? 0 : now - renderer.lastFrame;
    const delta = Math.min(elapsed / 1000, 0.1);
    renderer.lastFrame = now;
    if (renderer.args.animate) renderer.time += delta * renderer.args.values.speed;
    if (renderer.args.animate || renderer.dirty) draw(renderer);
    renderer.dirty = false;
  };
  renderer.frame = requestAnimationFrame(frame);
};

const createRenderer = (
  canvas: HTMLCanvasElement,
  args: ShaderArgs,
  report: (event: ShaderRenderEvent) => void,
): Renderer | null => {
  const gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  if (gl === null) {
    report(ShaderRenderEvent.FailedShader({ log: "This browser does not support WebGL2." }));
    return null;
  }

  const contextLost = (event: Event) => {
    event.preventDefault();
    report(
      ShaderRenderEvent.FailedContext({
        log: "Reload the page to start the shader again.",
      }),
    );
  };

  const renderer: Renderer = {
    gl,
    canvas,
    report,
    observer: null,
    program: null,
    uniforms: uniformsUnset(),
    texture: gl.createTexture(),
    imageWidth: 1200,
    imageHeight: 900,
    args,
    time: 0,
    lastFrame: 0,
    frame: null,
    dirty: true,
    contextLost,
  };

  if (renderer.texture === null) {
    report(ShaderRenderEvent.FailedShader({ log: "Could not create a WebGL texture." }));
    return null;
  }
  canvas.addEventListener("webglcontextlost", contextLost);
  gl.bindTexture(gl.TEXTURE_2D, renderer.texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  uploadDemoTexture(renderer);
  installSource(renderer, args.source);
  resize(renderer);

  const observer = new ResizeObserver(() => resize(renderer));
  observer.observe(canvas);
  renderer.observer = observer;
  startFrames(renderer);
  return renderer;
};

const dispose = (renderer: Renderer) => {
  if (renderer.frame !== null) cancelAnimationFrame(renderer.frame);
  renderer.observer?.disconnect();
  renderer.canvas.removeEventListener("webglcontextlost", renderer.contextLost);
  if (renderer.program !== null) renderer.gl.deleteProgram(renderer.program);
  if (renderer.texture !== null) renderer.gl.deleteTexture(renderer.texture);
};

const loadInto = (renderer: Renderer, imageUrl: string | null): Effect.Effect<void> =>
  Effect.gen(function* () {
    if (imageUrl === null) {
      uploadDemoTexture(renderer);
      return;
    }
    const image = yield* loadImage(imageUrl);
    if (image === null) {
      renderer.report(
        ShaderRenderEvent.FailedImage({
          log: "That image could not be loaded. Try a PNG, JPG, WebP, GIF, or SVG file.",
        }),
      );
      return;
    }
    uploadTexture(
      renderer,
      image,
      Math.max(1, image.naturalWidth),
      Math.max(1, image.naturalHeight),
    );
  });

const applyChanges = (renderer: Renderer, next: ShaderArgs): Effect.Effect<void> =>
  Effect.gen(function* () {
    if (next.source !== renderer.args.source) installSource(renderer, next.source);
    if (next.imageUrl !== renderer.args.imageUrl) yield* loadInto(renderer, next.imageUrl);
    renderer.args = next;
    renderer.dirty = true;
  });

export const RenderShader = Mount.makeStream(
  "shader/RenderShader",
  {
    args: {
      source: Schema.String,
      imageUrl: Schema.NullOr(Schema.String),
      animate: Schema.Boolean,
      values: ShaderValues,
    },
  },
  (canvas: HTMLCanvasElement, args, changes) =>
    Stream.callback<ShaderRenderEvent>((queue) => {
      const report = (event: ShaderRenderEvent) => {
        Queue.offerUnsafe(queue, event);
      };
      return Effect.gen(function* () {
        const renderer = yield* Effect.acquireRelease(
          Effect.sync(() => createRenderer(canvas, args, report)),
          (created) =>
            Effect.sync(() => {
              if (created !== null) dispose(created);
            }),
        );
        if (renderer === null) return yield* Effect.never;
        yield* Stream.runForEach(changes, (next) => applyChanges(renderer, next)).pipe(
          Effect.forkScoped,
        );
      });
    }),
);
