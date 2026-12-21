import type { Rng } from "./rng";

export type ToneModule = typeof import("tone");

export interface GeneratorContext {
  readonly tone: ToneModule;
  readonly output: import("tone").ToneAudioNode;
  readonly rng: Rng;
}

export interface Generator {
  readonly id: string;
  readonly title: string;
  readonly cover?: string;
  create(context: GeneratorContext): () => void;
}
