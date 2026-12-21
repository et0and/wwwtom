import type { Generator } from "./types";

export interface MediaSessionControls {
  onPlay: () => void;
  onPause: () => void;
}

export const setNowPlaying = (generator: Generator | undefined): void => {
  if (!("mediaSession" in navigator)) return;
  if (generator === undefined) {
    navigator.mediaSession.playbackState = "paused";
    return;
  }
  navigator.mediaSession.metadata = new MediaMetadata({
    title: generator.title,
    artist: "Tom Hackshaw",
    album: "Garden",
    artwork: generator.cover
      ? [{ src: generator.cover, sizes: "512x512", type: "image/jpeg" }]
      : [],
  });
  navigator.mediaSession.playbackState = "playing";
};

export const setMediaSessionControls = (controls: MediaSessionControls): void => {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.setActionHandler("play", () => controls.onPlay());
  navigator.mediaSession.setActionHandler("pause", () => controls.onPause());
};

export const clearMediaSessionControls = (): void => {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.setActionHandler("play", null);
  navigator.mediaSession.setActionHandler("pause", null);
  navigator.mediaSession.metadata = null;
};
