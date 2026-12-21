import { createRandom } from "./rng";
import type { Generator, ToneModule } from "./types";

export interface GardenEngine {
  play(generator: Generator, seed: string): void;
  stop(): void;
  getLevels(columns: number): number[];
  dispose(): void;
}

const FFT_FLOOR_DB = -100;
const FFT_CEIL_DB = -20;

interface PlaybackAudioSession {
  type: string;
}

const requestPlaybackSession = (): void => {
  if (!("audioSession" in navigator)) return;
  (navigator.audioSession as PlaybackAudioSession).type = "playback";
};

const readLevels = (analyser: import("tone").Analyser, columns: number): number[] => {
  const values = analyser.getValue();
  if (!(values instanceof Float32Array)) return Array.from({ length: columns }, () => 0);
  const binsPerColumn = Math.max(1, Math.floor(values.length / columns));
  const levels: number[] = [];
  for (let column = 0; column < columns; column++) {
    let sum = 0;
    for (let bin = 0; bin < binsPerColumn; bin++) {
      const db = values[column * binsPerColumn + bin] ?? FFT_FLOOR_DB;
      sum += Math.max(0, Math.min(1, (db - FFT_FLOOR_DB) / (FFT_CEIL_DB - FFT_FLOOR_DB)));
    }
    levels.push(sum / binsPerColumn);
  }
  return levels;
};

export const createEngine = async (): Promise<GardenEngine> => {
  const tone: ToneModule = await import("tone");
  await tone.start();

  requestPlaybackSession();

  const master = new tone.Gain(0.8);
  const limiter = new tone.Limiter(-1);
  const waveform = new tone.Analyser("waveform", 512);
  const spectrum = new tone.Analyser("fft", 64);
  master.connect(limiter);
  limiter.connect(waveform);
  limiter.connect(spectrum);
  limiter.toDestination();

  const context = tone.getContext();
  const resumeOnVisible = (): void => {
    if (document.visibilityState === "visible") void context.resume();
  };
  document.addEventListener("visibilitychange", resumeOnVisible);

  const transport = tone.getTransport();
  let disposeCurrent: (() => void) | undefined;

  const stop = (): void => {
    transport.stop();
    transport.cancel();
    transport.position = 0;
    disposeCurrent?.();
    disposeCurrent = undefined;
  };

  const play = (generator: Generator, seed: string): void => {
    stop();
    disposeCurrent = generator.create({ tone, output: master, rng: createRandom(seed) });
    transport.start();
  };

  const dispose = (): void => {
    stop();
    document.removeEventListener("visibilitychange", resumeOnVisible);
    waveform.dispose();
    spectrum.dispose();
    limiter.dispose();
    master.dispose();
  };

  return {
    play,
    stop,
    getLevels: (columns) => readLevels(spectrum, columns),
    dispose,
  };
};
